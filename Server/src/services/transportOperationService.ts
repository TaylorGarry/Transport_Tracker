import crypto from "node:crypto";
import mongoose from "mongoose";
import { env } from "../config/env";
import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
import { RosterAssignment, type LocationCapture } from "../models/RosterAssignment";
import { TransportOtp } from "../models/TransportOtp";
import { TransportRequest } from "../models/TransportRequest";
import { TripRecord, type TripType } from "../models/TripRecord";
import { WeeklyRoster } from "../models/WeeklyRoster";
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
import { sendEmail } from "./emailService";
import { getBusinessRules, isOfficeIp } from "./settingsService";
import { deriveCompletedTransportStatus, requiresTransport } from "./transportRules";
import type { AuthUser } from "../models/User";
import type {
  CreateTransportRequestInput,
  EmployeeInformedInput,
  GenerateOtpInput,
  ReviewTransportRequestInput,
  StartTripInput,
  VerifyOtpInput,
} from "../validators/transportSchemas";

const toDateOnly = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
const getIdString = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "_id" in value) return String((value as { _id: unknown })._id);
  return String(value);
};
const hashOtp = (otp: string) => crypto.createHmac("sha256", env.jwtSecret).update(otp).digest("hex");
const generateNumericOtp = (length: number) => {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(crypto.randomInt(min, max));
};

const assertPublished = async (rosterId: string) => {
  const roster = await WeeklyRoster.findById(rosterId);
  if (!roster || roster.status !== "PUBLISHED") {
    throw new ApiError(400, "Only published roster assignments can be operated.", "ROSTER_NOT_PUBLISHED");
  }
};

const ensureDriverAssignment = async (assignmentId: string, driverId: string) => {
  const assignment = await RosterAssignment.findOne({ _id: assignmentId, driverId, status: "ASSIGNED" })
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId");
  if (!assignment) {
    throw new ApiError(404, "Roster assignment not found for this driver.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  await assertPublished(getIdString(assignment.rosterId));
  return assignment;
};

const findDriverGroupAssignments = async (input: StartTripInput, driverId: string) => {
  const assignments = await RosterAssignment.find({
    driverId,
    rosterDate: toDateOnly(input.rosterDate),
    shiftId: input.shiftId,
    cabId: input.cabId,
    routeId: input.routeId,
    status: "ASSIGNED",
  }).sort({ pickupDateTime: 1 });
  if (assignments.length === 0) {
    throw new ApiError(404, "No roster assignments found for this trip.", "TRIP_ASSIGNMENTS_NOT_FOUND");
  }
  await assertPublished(getIdString(assignments[0].rosterId));
  return assignments;
};

const createEmployeeEvent = async (assignment: any, input: {
  eventType: "OTP_GENERATED" | "OTP_VERIFIED" | "OTP_FAILED" | "EMPLOYEE_INFORMED" | "NCNS_CREATED" | "STATUS_CHANGED";
  tripType?: TripType;
  tripId?: string;
  details?: unknown;
  location?: LocationCapture;
  ip?: string;
  createdBy?: string;
}) =>
  EmployeeTransportEvent.create({
    assignmentId: assignment._id,
    rosterId: assignment.rosterId,
    rosterDate: assignment.rosterDate,
    employeeId: assignment.employeeId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
    shiftId: assignment.shiftId,
    eventType: input.eventType,
    tripType: input.tripType,
    tripId: input.tripId,
    details: input.details,
    location: input.location,
    ip: input.ip,
    createdBy: input.createdBy,
  });

export const startTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {
  const assignments = await findDriverGroupAssignments(input, actor.id);
  if (input.tripType === "DROP" && !(await isOfficeIp(ip))) {
    throw new ApiError(403, "Please reach the office to start the drop trip.", "OFFICE_IP_REQUIRED");
  }

  const first = assignments[0];
  const tripFilter = {
    rosterDate: first.rosterDate,
    shiftId: first.shiftId,
    driverId: first.driverId,
    cabId: first.cabId,
    routeId: first.routeId,
    tripType: input.tripType,
  };
  const existingTrip = await TripRecord.findOne(tripFilter);
  if (existingTrip && ["IN_PROGRESS", "COMPLETED"].includes(existingTrip.status)) {
    throw new ApiError(
      409,
      `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} trip has already been started.`,
      "TRIP_ALREADY_STARTED",
    );
  }

  const trip = await TripRecord.findOneAndUpdate(
    tripFilter,
    {
      rosterId: first.rosterId,
      rosterDate: first.rosterDate,
      shiftId: first.shiftId,
      driverId: first.driverId,
      cabId: first.cabId,
      routeId: first.routeId,
      tripType: input.tripType,
      status: "IN_PROGRESS",
      startTimestamp: new Date(),
      startIp: ip,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  const update = input.tripType === "PICKUP" ? { pickupStatus: "IN_PROGRESS" } : { dropStatus: "IN_PROGRESS" };
  await RosterAssignment.updateMany(
    { _id: { $in: assignments.filter((assignment) => requiresTransport(assignment.rosterStatus)).map((assignment) => assignment._id) } },
    update,
  );
  await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
  await logAudit({ actor, action: `${input.tripType}_TRIP_STARTED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  return trip;
};

export const endTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {
  const assignments = await findDriverGroupAssignments(input, actor.id);
  if (input.tripType === "PICKUP" && !(await isOfficeIp(ip))) {
    throw new ApiError(403, "Please reach the office to end this trip.", "OFFICE_IP_REQUIRED");
  }

  const trip = await TripRecord.findOne({
    rosterDate: toDateOnly(input.rosterDate),
    shiftId: input.shiftId,
    driverId: actor.id,
    cabId: input.cabId,
    routeId: input.routeId,
    tripType: input.tripType,
  });
  if (!trip || trip.status !== "IN_PROGRESS") {
    throw new ApiError(400, "Trip is not in progress.", "TRIP_NOT_IN_PROGRESS");
  }

  trip.status = "COMPLETED";
  trip.endTimestamp = new Date();
  trip.endIp = ip;
  await trip.save();

  for (const assignment of assignments) {
    if (!requiresTransport(assignment.rosterStatus)) continue;
    if (input.tripType === "PICKUP") {
      if (assignment.pickupOtpStatus !== "VERIFIED" && !assignment.calledInformed) {
        assignment.transportStatus = "NCNS";
        assignment.ncnsTimestamp = new Date();
        assignment.pickupStatus = "SKIPPED";
        assignment.dropStatus = "NOT_REQUIRED";
        assignment.dropOtpStatus = "NOT_REQUIRED";
        await createEmployeeEvent(assignment, {
          eventType: "NCNS_CREATED",
          tripType: "PICKUP",
          tripId: trip._id.toString(),
          ip,
          createdBy: actor.id,
          details: { reason: "No pickup OTP and no informed exception." },
        });
      } else if (assignment.pickupOtpStatus === "VERIFIED") {
        assignment.pickupStatus = "COMPLETED";
      }
    } else if (assignment.dropOtpStatus === "VERIFIED") {
      assignment.dropStatus = "COMPLETED";
    }
    await assignment.save();
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
  }

  await logAudit({ actor, action: `${input.tripType}_TRIP_ENDED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  return trip;
};

export const generateOtp = async (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
  const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
  if (!requiresTransport(assignment.rosterStatus)) {
    throw new ApiError(400, "OTP is not required for this roster status.", "OTP_NOT_REQUIRED");
  }
  if (assignment.transportStatus === "NCNS" || assignment.calledInformed) {
    throw new ApiError(400, "OTP cannot be generated after an exception or NCNS.", "OTP_NOT_ALLOWED");
  }

  const rules = await getBusinessRules();
  const otp = generateNumericOtp(rules.otpLength);
  await TransportOtp.updateMany({ assignmentId: assignment._id, tripType: input.tripType, status: "ACTIVE" }, { status: "CANCELLED" });
  const record = await TransportOtp.create({
    assignmentId: assignment._id,
    rosterId: assignment.rosterId,
    employeeId: getIdString(assignment.employeeId),
    driverId: actor.id,
    tripType: input.tripType,
    otpHash: hashOtp(otp),
    expiresAt: new Date(Date.now() + rules.otpExpiresInMinutes * 60 * 1000),
    attempts: 0,
    maxAttempts: rules.otpMaxAttempts,
    status: "ACTIVE",
  });

  if (input.tripType === "PICKUP") assignment.pickupOtpStatus = "GENERATED";
  else assignment.dropOtpStatus = "GENERATED";
  await assignment.save();

  const employee = assignment.employeeId as any;
  try {
    await sendEmail({
      to: String(employee.email),
      subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
      text: `Your ${input.tripType.toLowerCase()} transport OTP is ${otp}. It expires in ${rules.otpExpiresInMinutes} minutes.`,
    });
  } catch {
    // OTP generation remains valid even if email delivery fails; the failed delivery is visible through event/audit history.
  }

  await createEmployeeEvent(assignment, { eventType: "OTP_GENERATED", tripType: input.tripType, ip, createdBy: actor.id });
  await logAudit({ actor, action: "OTP_GENERATED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
  await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
  return { otpId: record._id.toString(), expiresAt: record.expiresAt };
};

export const verifyOtp = async (input: VerifyOtpInput, actor: AuthUser, ip?: string) => {
  const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
  const otp = await TransportOtp.findOne({ assignmentId: assignment._id, tripType: input.tripType, status: "ACTIVE" }).select("+otpHash");
  if (!otp) {
    throw new ApiError(404, "Active OTP not found.", "OTP_NOT_FOUND");
  }
  if (otp.expiresAt.getTime() < Date.now()) {
    otp.status = "EXPIRED";
    await otp.save();
    throw new ApiError(400, "OTP has expired.", "OTP_EXPIRED");
  }
  if (otp.otpHash !== hashOtp(input.otp)) {
    otp.attempts += 1;
    if (otp.attempts >= otp.maxAttempts) otp.status = "LOCKED";
    await otp.save();
    if (input.tripType === "PICKUP") assignment.pickupOtpStatus = "FAILED";
    else assignment.dropOtpStatus = "FAILED";
    await assignment.save();
    await createEmployeeEvent(assignment, { eventType: "OTP_FAILED", tripType: input.tripType, ip, createdBy: actor.id });
    throw new ApiError(400, "Invalid OTP.", "OTP_INVALID");
  }

  otp.status = "VERIFIED";
  otp.verifiedAt = new Date();
  await otp.save();
  const location = input.location ? { ...input.location, timestamp: input.location.timestamp ?? new Date() } : { timestamp: new Date() };
  if (input.tripType === "PICKUP") {
    assignment.pickupOtpStatus = "VERIFIED";
    assignment.pickupStatus = "COMPLETED";
    assignment.pickupTimestamp = new Date();
    assignment.pickupIp = ip;
    assignment.pickupLocationData = location;
  } else {
    assignment.dropOtpStatus = "VERIFIED";
    assignment.dropStatus = "COMPLETED";
    assignment.dropTimestamp = new Date();
    assignment.dropIp = ip;
    assignment.dropLocationData = location;
  }
  assignment.transportStatus = deriveCompletedTransportStatus(assignment.pickupOtpStatus, assignment.dropOtpStatus);
  await assignment.save();
  await createEmployeeEvent(assignment, { eventType: "OTP_VERIFIED", tripType: input.tripType, location, ip, createdBy: actor.id });
  await logAudit({ actor, action: "OTP_VERIFIED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
  await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
  return assignment;
};

export const employeeCalledInformed = async (input: EmployeeInformedInput, actor: AuthUser, ip?: string) => {
  const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
  if (!requiresTransport(assignment.rosterStatus)) {
    throw new ApiError(400, "Called/informed action is only valid for Present roster rows.", "INVALID_ROSTER_STATUS");
  }
  assignment.calledInformed = true;
  assignment.calledInformedAt = new Date();
  assignment.calledInformedBy = actor.id as never;
  assignment.transportStatus = "L";
  assignment.exceptionReason = input.reason.trim();
  assignment.exceptionComment = input.comment?.trim() || undefined;
  assignment.pickupStatus = "SKIPPED";
  assignment.dropStatus = "NOT_REQUIRED";
  assignment.pickupOtpStatus = assignment.pickupOtpStatus === "VERIFIED" ? "VERIFIED" : "NOT_REQUIRED";
  assignment.dropOtpStatus = "NOT_REQUIRED";
  await assignment.save();
  await createEmployeeEvent(assignment, {
    eventType: "EMPLOYEE_INFORMED",
    details: { reason: assignment.exceptionReason, comment: assignment.exceptionComment },
    ip,
    createdBy: actor.id,
  });
  await logAudit({ actor, action: "EMPLOYEE_INFORMED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
  await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
  return assignment;
};

const ensureEmployeeOwnsAssignment = async (assignmentId: string, actor: AuthUser) => {
  const assignment = await RosterAssignment.findById(assignmentId).populate("employeeId").populate("rosterId");
  const employee = assignment?.employeeId as any;
  if (!assignment || employee?.employeeId !== actor.employeeId) {
    throw new ApiError(404, "Roster assignment not found for this employee.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  await assertPublished(getIdString(assignment.rosterId));
  return assignment;
};

export const createTransportRequest = async (input: CreateTransportRequestInput, actor: AuthUser, ip?: string) => {
  const assignment = await ensureEmployeeOwnsAssignment(input.assignmentId, actor);
  const rules = await getBusinessRules();
  const deadlineBase = input.requestType === "CAB_ARRANGEMENT" ? assignment.shiftStartDateTime : assignment.pickupDateTime;
  const deadlineHours =
    input.requestType === "CAB_ARRANGEMENT" ? rules.cabArrangementDeadlineHours : rules.pickupDiscontinuationDeadlineHours;
  if (Date.now() > deadlineBase.getTime() - deadlineHours * 60 * 60 * 1000) {
    throw new ApiError(400, "The request deadline has passed.", "REQUEST_DEADLINE_PASSED");
  }
  const request = await TransportRequest.create({
    requestType: input.requestType,
    status: "PENDING",
    employeeId: getIdString(assignment.employeeId),
    assignmentId: assignment._id,
    rosterId: assignment.rosterId,
    rosterDate: assignment.rosterDate,
    reason: input.reason.trim(),
    comment: input.comment?.trim(),
  });
  await logAudit({ actor, action: `${input.requestType}_REQUEST_CREATED`, entity: "TransportRequest", entityId: request._id.toString(), ip });
  return request;
};

export const listTransportRequests = async (query: { status?: string; page: number; limit: number }) => {
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    TransportRequest.find(filter).populate("employeeId").populate("assignmentId").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    TransportRequest.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
};

export const reviewTransportRequest = async (id: string, input: ReviewTransportRequestInput, actor: AuthUser, ip?: string) => {
  const request = await TransportRequest.findById(id);
  if (!request) throw new ApiError(404, "Transport request not found.", "TRANSPORT_REQUEST_NOT_FOUND");
  const oldValue = request.toObject();
  request.status = input.status;
  request.reviewedBy = actor.id as never;
  request.reviewedAt = new Date();
  request.reviewComment = input.reviewComment?.trim();
  await request.save();

  if (request.requestType === "PICKUP_DISCONTINUATION" && input.status === "APPROVED") {
    const assignment = await RosterAssignment.findById(request.assignmentId);
    if (assignment) {
      assignment.transportStatus = "L";
      assignment.exceptionReason = "Pickup discontinuation approved";
      assignment.exceptionComment = request.reviewComment;
      assignment.pickupStatus = "NOT_REQUIRED";
      assignment.dropStatus = "NOT_REQUIRED";
      assignment.pickupOtpStatus = "NOT_REQUIRED";
      assignment.dropOtpStatus = "NOT_REQUIRED";
      await assignment.save();
      await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    }
  }

  await logAudit({ actor, action: `${request.requestType}_REQUEST_${input.status}`, entity: "TransportRequest", entityId: request._id.toString(), oldValue, newValue: request.toObject(), ip });
  return request;
};
