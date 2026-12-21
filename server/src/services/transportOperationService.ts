import crypto from "node:crypto";
import { env } from "../config/env";
import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
import { RosterAssignment, type LocationCapture } from "../models/RosterAssignment";
import { TransportRequest } from "../models/TransportRequest";
import { TripRecord, type TripType } from "../models/TripRecord";
import { TripLocationPoint } from "../models/TripLocationPoint";
import { WeeklyRoster } from "../models/WeeklyRoster"; 
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
import { recordTripLocationPoint, retainTripLocationHistoryForAWeekAfterEnd } from "./tripLocationService";
import { getBusinessRules } from "./settingsService";
import { requiresTransport } from "./transportRules";
import {
  findTaskManagerEmployeeIdsBySearch,
  getTaskManagerEmployeeByIdentifier,
  getTaskManagerEmployeesByIds,
} from "./employeeService";
import type { AuthUser } from "../models/User";
import type {
  CreateTransportRequestInput,
  EmployeeInformedInput,
  ReviewTransportRequestInput,
  StartTripInput,
} from "../validators/transportSchemas";


const toDateOnly = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
const toDateRange = (value: Date) => {
  const start = toDateOnly(value);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};
const getIdString = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "_id" in value) return String((value as { _id: unknown })._id);
  return String(value);
};

  
const requiresAssignedTransport = (assignment: {
  rosterStatus: Parameters<typeof requiresTransport>[0];
  transportStatus: string;
  exceptionReason?: string;         
  pickupOtpStatus: string;
  dropOtpStatus: string;
}): boolean => {
  if (requiresTransport(assignment.rosterStatus) || assignment.transportStatus === "CAB_ARRANGED") return true;

 
  return Boolean(assignment.exceptionReason?.toLowerCase().includes("cab reassignment approved"));
};
const hashOtp = (otp: string) => crypto.createHmac("sha256", env.jwtSecret).update(otp).digest("hex");
const OTP_VALIDITY_MS = 2 * 60 * 60 * 1000;
const otpGenerationInFlight = new Map<string, Promise<any>>();
const generateNumericOtp = (length: number) => {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(crypto.randomInt(min, max));
};

const assertPublished = async (rosterId: string) => {
  const roster = await WeeklyRoster.findById(rosterId); 
  if (!roster || roster.status !== "PUBLISHED") {
    console.error("[TRANSPORT_SERVICE] Roster not published:", { rosterId, found: !!roster, status: roster?.status });
    throw new ApiError(400, "Only published roster assignments can be operated.", "ROSTER_NOT_PUBLISHED");
  }
};

const assertRosterStatusImported = (assignment: { rosterStatusImported?: boolean }) => {
  if (!assignment.rosterStatusImported) {
    throw new ApiError(400, "Roster status has not been uploaded for this employee.", "ROSTER_STATUS_NOT_IMPORTED");
  }
};

const ensureDriverAssignment = async (assignmentId: string, driverId: string) => {
  const assignment = await RosterAssignment.findOne({ _id: assignmentId, driverId, status: "ASSIGNED" })
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId");
  if (!assignment) {
    console.error("[TRANSPORT_SERVICE] Assignment not found:", { assignmentId, driverId });
    throw new ApiError(404, "Roster assignment not found for this driver.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  await assertPublished(getIdString(assignment.rosterId));
  return assignment;
};

const findDriverGroupAssignments = async (input: StartTripInput, driverId: string) => {
  const { start, end } = toDateRange(input.rosterDate);

  const assignments = await RosterAssignment.find({
    driverId,
    status: "ASSIGNED",
    rosterDate: { $gte: start, $lt: end },
  })
    .populate("rosterId")
    .sort({ pickupDateTime: 1 });

  const publishedAssignments = assignments.filter((assignment) => {
    const roster = assignment.rosterId as any;
    return roster?.status === "PUBLISHED";
  });

  const targetKey = [toDateOnly(input.rosterDate).toISOString().slice(0, 10), input.shiftId, input.cabId, input.routeId].join("|");
  const grouped = new Map<string, typeof publishedAssignments>();
  publishedAssignments.forEach((assignment) => {
    const key = [
      toDateOnly(assignment.rosterDate).toISOString().slice(0, 10),
      getIdString(assignment.shiftId),
      getIdString(assignment.cabId),
      getIdString(assignment.routeId),
    ].join("|");
    const list = grouped.get(key) ?? [];
    list.push(assignment);
    grouped.set(key, list);
  });

  const resolvedAssignments = grouped.get(targetKey) ?? (grouped.size === 1 ? Array.from(grouped.values())[0] : []);

  if (resolvedAssignments.length === 0) {
    console.error("[TRANSPORT_SERVICE] No assignments found for trip");
    throw new ApiError(404, "No roster assignments found for this trip.", "TRIP_ASSIGNMENTS_NOT_FOUND");
  }

  if (resolvedAssignments.some((assignment) => !assignment.rosterStatusImported)) {
    throw new ApiError(400, "Roster status has not been uploaded for all employees in this trip.", "ROSTER_STATUS_NOT_IMPORTED");
  }

  await assertPublished(getIdString(resolvedAssignments[0].rosterId));
  return resolvedAssignments;
};

const createEmployeeEvent = async (assignment: any, input: {
  eventType: "OTP_GENERATED" | "OTP_VERIFIED" | "OTP_FAILED" | "EMPLOYEE_INFORMED" | "NCNS_CREATED" | "STATUS_CHANGED";
  tripType?: TripType;
  tripId?: string;
  details?: unknown;
  location?: LocationCapture;
  ip?: string;
  createdBy?: string;
}) => {
  return EmployeeTransportEvent.create({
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
};

const reverseGeocode = async (latitude: number, longitude: number): Promise<string | undefined> => {
  try {
    const query = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude) });
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
      headers: { "User-Agent": "TransportTracker/1.0" },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return undefined;
    const result = (await response.json()) as { display_name?: string };
    return result.display_name?.trim() || undefined;
  } catch {
    return undefined;
  }
};

export const startTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {

  const assignments = await findDriverGroupAssignments(input, actor.id);

  const first = assignments[0];
  if (input.tripType === "DROP") {
    const pickupTrip = await TripRecord.findOne({
      rosterDate: first.rosterDate,
      shiftId: first.shiftId,
      driverId: first.driverId,
      cabId: first.cabId,
      routeId: first.routeId,
      tripType: "PICKUP",
    });
    if (!pickupTrip || pickupTrip.status !== "COMPLETED") {
      throw new ApiError(
        400,
        "Complete the pickup trip before starting the drop trip.",
        "PICKUP_TRIP_NOT_COMPLETED",
      );
    }
  }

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
    console.error("[TRANSPORT_SERVICE] Trip already started:", existingTrip.status);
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
  const transportAssignments = assignments.filter(requiresAssignedTransport);

  await RosterAssignment.updateMany(
    { _id: { $in: transportAssignments.map((assignment) => assignment._id) } },
    { $set: { ...update, liveTrackingStage: input.tripType }, $unset: { liveDriverLocation: 1 } },
  );

  await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
  await logAudit({ actor, action: `${input.tripType}_TRIP_STARTED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  
  return trip;
};

export const endTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {

  const assignments = await findDriverGroupAssignments(input, actor.id);

  const first = assignments[0];
  const trip = await TripRecord.findOne({
    rosterDate: first.rosterDate,
    shiftId: first.shiftId,
    driverId: first.driverId,
    cabId: first.cabId,
    routeId: first.routeId,
    tripType: input.tripType,
  });

  if (!trip || trip.status !== "IN_PROGRESS") {
    console.error("[TRANSPORT_SERVICE] Trip not in progress:", { found: !!trip, status: trip?.status });
    throw new ApiError(400, "Trip is not in progress.", "TRIP_NOT_IN_PROGRESS");
  }

  trip.status = "COMPLETED";
  trip.endTimestamp = new Date();
  trip.endIp = ip;
  await trip.save();
  await retainTripLocationHistoryForAWeekAfterEnd(trip._id, trip.endTimestamp);
  for (const assignment of assignments) {
    if (!requiresAssignedTransport(assignment)) continue;

    if (input.tripType === "PICKUP") {
      const pickupQrScanned = Boolean(assignment.startPickupLocation?.timestamp);
      if (assignment.pickupOtpStatus !== "VERIFIED" && !pickupQrScanned && !assignment.calledInformed) {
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
      } else if (assignment.pickupOtpStatus === "VERIFIED" || pickupQrScanned) {
        assignment.pickupStatus = "COMPLETED";
      }
    } else if (assignment.dropOtpStatus === "VERIFIED") {
      assignment.dropStatus = "COMPLETED";
    }
    await assignment.save();
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
  }

  await RosterAssignment.updateMany(
    { rosterDate: first.rosterDate, shiftId: first.shiftId, driverId: first.driverId, cabId: first.cabId, routeId: first.routeId, status: "ASSIGNED" },
    { $unset: { liveTrackingStage: 1, liveDriverLocation: 1 } },
  );
  await logAudit({ actor, action: `${input.tripType}_TRIP_ENDED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  return trip;
};

export const updateLiveDriverLocation = async (input: StartTripInput & LocationCapture, actor: AuthUser) => {
  const assignments = await findDriverGroupAssignments(input, actor.id);
  const first = assignments[0];
  const trip = await TripRecord.findOne({
    rosterDate: first.rosterDate,
    shiftId: first.shiftId,
    driverId: first.driverId,
    cabId: first.cabId,
    routeId: first.routeId,
    tripType: input.tripType,
  });
  if (!trip || trip.status !== "IN_PROGRESS") {
    throw new ApiError(409, "Live location can only be shared during an active trip.", "TRIP_NOT_IN_PROGRESS");
  }
  const pointType = (await TripLocationPoint.exists({ tripId: trip._id })) ? "LOCATION" : "TRIP_START";
  const location = { latitude: input.latitude, longitude: input.longitude, accuracy: input.accuracy, timestamp: new Date() };
  await recordTripLocationPoint(trip, location, { pointType });
  const updateResult = await RosterAssignment.updateMany(
    { _id: { $in: assignments.map((assignment) => assignment._id) }, driverId: actor.id, status: "ASSIGNED" },
    { $set: { liveDriverLocation: location, liveTrackingStage: input.tripType } },
  );
  if (updateResult.matchedCount === 0) {
    throw new ApiError(404, "No active assignments were found for this driver trip.", "TRIP_ASSIGNMENTS_NOT_FOUND");
  }
  return { updated: updateResult.modifiedCount, matched: updateResult.matchedCount, tripId: trip._id.toString(), pointType };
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

  if (!actor.employeeId) {
    console.error("[TRANSPORT_SERVICE] Assignment not owned by employee");
    throw new ApiError(404, "Roster assignment not found for this employee.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  const employee = await getTaskManagerEmployeeByIdentifier(actor.employeeId);
  const assignment = await RosterAssignment.findById(assignmentId).populate("rosterId");
  if (!assignment || getIdString(assignment.employeeId) !== employee.id) {
    console.error("[TRANSPORT_SERVICE] Assignment not owned by employee");
    throw new ApiError(404, "Roster assignment not found for this employee.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  await assertPublished(getIdString(assignment.rosterId));
  return assignment;
};

export const createTransportRequest = async (input: CreateTransportRequestInput, actor: AuthUser, ip?: string) => {
  const assignment = await ensureEmployeeOwnsAssignment(input.assignmentId, actor);
  const rules = await getBusinessRules();
  const isPresentRoster = requiresTransport(assignment.rosterStatus);

  if (input.requestType === "PICKUP_DISCONTINUATION" && !isPresentRoster) {
    throw new ApiError(400, "Pickup discontinuation is only valid for present roster rows.", "INVALID_ROSTER_STATUS");
  }
  if (input.requestType === "CAB_REASSIGNMENT" && isPresentRoster) {
    throw new ApiError(400, "Cab reassignment is only valid for week off or leave rows.", "INVALID_ROSTER_STATUS");
  }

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

export const listTransportRequests = async (query: { status?: string; requestType?: string; requestTypes?: string; history?: "true" | "false"; search?: string; page: number; limit: number }) => {

  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.requestType) filter.requestType = query.requestType;
  if (query.requestTypes) {
    filter.requestType = { $in: query.requestTypes.split(",").filter(Boolean) };
  }
  if (query.history === "true") filter.status = { $ne: "PENDING" };
  if (query.search) {
    const matchingEmployeeIds = await findTaskManagerEmployeeIdsBySearch(query.search);
    filter.employeeId = { $in: matchingEmployeeIds };
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    TransportRequest.find(filter).populate("assignmentId").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    TransportRequest.countDocuments(filter),
  ]);

  const employeeLookup = await getTaskManagerEmployeesByIds(
    items.map((item) => getIdString(item.employeeId)),
  );
  const serializedItems = items.map((item) => ({
    ...item.toObject(),
    employeeId: employeeLookup.get(getIdString(item.employeeId)) ?? getIdString(item.employeeId),
  }));
  return { items: serializedItems, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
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
  } else if (request.requestType === "CAB_REASSIGNMENT" && input.status === "APPROVED") {
    const assignment = await RosterAssignment.findById(request.assignmentId);
    if (assignment) {
      assignment.transportStatus = "CAB_ARRANGED";
      assignment.exceptionReason = "Cab reassignment approved";
      assignment.exceptionComment = request.reviewComment;
      assignment.pickupStatus = "NOT_STARTED";
      assignment.dropStatus = "NOT_STARTED";
      assignment.pickupOtpStatus = "NOT_GENERATED";
      assignment.dropOtpStatus = "NOT_GENERATED";
      await assignment.save();
      await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    }
  }

  await logAudit({ 
    actor, 
    action: `${request.requestType}_REQUEST_${input.status}`, 
    entity: "TransportRequest", 
    entityId: request._id.toString(), 
    oldValue, 
    newValue: request.toObject(), 
    ip 
  });
  return request;
};
