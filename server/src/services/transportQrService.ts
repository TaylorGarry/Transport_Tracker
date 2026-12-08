import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { ROLES } from "../constants/access";
import { env } from "../config/env";
import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import { RosterAssignment, type LocationCapture } from "../models/RosterAssignment";
import { TripRecord } from "../models/TripRecord";
import { recordTripLocationPoint } from "./tripLocationService";
import { TransportQrToken, type QrStage } from "../models/TransportQrToken";
import type { AuthUser } from "../models/User";
import { ApiError } from "../utils/apiError";
import { requiresTransport } from "./transportRules";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";

const QR_LIFETIME_MS = 5 * 60_000;
const STAGE_WINDOW_MS = 20 * 60_000;
const hashQrToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const STAGE_INFO: Record<QrStage, { tripType: "PICKUP" | "DROP"; scheduledField: "pickupDateTime" | "dropDateTime" | "startDropDateTime" | "endDropDateTime"; locationField: "pickupLocation" | "dropLocation" }> = {
  START_PICKUP: { tripType: "PICKUP", scheduledField: "pickupDateTime", locationField: "pickupLocation" },
  END_PICKUP: { tripType: "PICKUP", scheduledField: "dropDateTime", locationField: "dropLocation" },
  START_DROP: { tripType: "DROP", scheduledField: "startDropDateTime", locationField: "dropLocation" },
  END_DROP: { tripType: "DROP", scheduledField: "endDropDateTime", locationField: "pickupLocation" },
};

const stageDate = (assignment: any, stage: QrStage): Date => {
  const date = assignment[STAGE_INFO[stage].scheduledField];
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ApiError(400, `A scheduled time is missing for ${stage.replaceAll("_", " ").toLowerCase()}.`, "QR_STAGE_TIME_MISSING");
  }
  return date;
};

const isStageClosed = (assignment: any, stage: QrStage): boolean => {
  const location = assignment[stageLocationProperty(stage)];
  return Boolean(location?.timestamp || location?.locationText === "NA");
};

const stageLocationProperty = (stage: QrStage) => ({
  START_PICKUP: "startPickupLocation",
  END_PICKUP: "endPickupLocation",
  START_DROP: "startDropLocation",
  END_DROP: "endDropLocation",
} as const)[stage];

const markStageNa = async (assignment: any, stage: QrStage, reason: string) => {
  if (isStageClosed(assignment, stage)) return false;
  let scheduledAt: Date | undefined;
  try { scheduledAt = stageDate(assignment, stage); } catch { /* a stage without a schedule has no expiry record */ }
  const info = STAGE_INFO[stage];
  const marker = { locationText: "NA", address: "NA" };
  assignment[stageLocationProperty(stage)] = marker;
  await EmployeeTransportEvent.create({
    assignmentId: assignment._id,
    rosterId: (assignment.rosterId as any)._id ?? assignment.rosterId,
    rosterDate: assignment.rosterDate,
    employeeId: assignment.employeeId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
    shiftId: assignment.shiftId,
    tripType: info.tripType,
    eventType: eventTypeForStage(stage),
    location: marker,
    details: { qrData: { stage, status: "NA", reason, ...(scheduledAt ? { scheduledAt: scheduledAt.toISOString() } : {}) } },
  });
  return true;
};

export const closeUnscannedTripStartStage = async (assignment: any, tripType: "PICKUP" | "DROP") => {
  const stage: QrStage = tripType === "PICKUP" ? "START_PICKUP" : "START_DROP";
  if (await markStageNa(assignment, stage, `${tripType} trip ended before this QR stage was scanned`)) {
    await assignment.save();
    await rebuildDailyTransportRecordForAssignment(String(assignment._id));
  }
};

export const closeExpiredStages = async (assignment: any) => {
  const now = new Date();
  let changed = false;
  for (const stage of ["START_PICKUP", "END_PICKUP", "START_DROP", "END_DROP"] as QrStage[]) {
    if (isStageClosed(assignment, stage)) continue;
    let scheduledAt: Date;
    try { scheduledAt = stageDate(assignment, stage); } catch { continue; }
    if (now.getTime() <= scheduledAt.getTime() + STAGE_WINDOW_MS) continue;
    changed = await markStageNa(assignment, stage, "No action was done within the scheduled window") || changed;
  }
  if (changed) {
    await assignment.save();
    await rebuildDailyTransportRecordForAssignment(String(assignment._id));
  }
};

const assertTripStatusForStage = async (assignment: any, stage: QrStage) => {
  const trip = await TripRecord.findOne({
    rosterDate: assignment.rosterDate,
    shiftId: assignment.shiftId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
    tripType: STAGE_INFO[stage].tripType,
  }).select("status");
  const requiredTripStatus = stage === "START_PICKUP" || stage === "START_DROP" ? "IN_PROGRESS" : "COMPLETED";
  if (trip?.status !== requiredTripStatus) {
    const action = requiredTripStatus === "IN_PROGRESS" ? "start" : "end";
    throw new ApiError(400, `The driver must ${action} the ${STAGE_INFO[stage].tripType.toLowerCase()} trip before this QR stage.`, "QR_TRIP_ACTION_REQUIRED");
  }
};

const reverseGeocode = async (latitude: number, longitude: number): Promise<string | undefined> => {
  try {
    const query = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude), zoom: "18", addressdetails: "1" });
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
      headers: { "User-Agent": "TransportTracker/1.0" },
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return undefined;
    const result = (await response.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const address = result.address ?? {};
    const locality = address.city || address.town || address.village || address.county || address.state_district;
    const parts = [address.amenity || address.building || address.road, address.neighbourhood || address.suburb || address.quarter, locality, address.state]
      .filter((part): part is string => Boolean(part?.trim()));
    const uniqueParts = parts.filter((part, index) => parts.findIndex((candidate) => candidate.toLowerCase() === part.toLowerCase()) === index);
    return uniqueParts.join(", ") || result.display_name?.trim() || undefined;
  } catch {
    return undefined;
  }
};

const enrichScannedLocationNames = async (
  eventId: string,
  assignmentId: string,
  stage: QrStage,
  scanTime: Date,
  employeeLocation: LocationCapture,
  driverLocation: LocationCapture,
) => {
  try {
    const employeeName = !employeeLocation.address && !employeeLocation.locationText && typeof employeeLocation.latitude === "number" && typeof employeeLocation.longitude === "number"
      ? await reverseGeocode(employeeLocation.latitude, employeeLocation.longitude)
      : undefined;
    const driverName = !driverLocation.address && !driverLocation.locationText && typeof driverLocation.latitude === "number" && typeof driverLocation.longitude === "number"
      ? await reverseGeocode(driverLocation.latitude, driverLocation.longitude)
      : undefined;
    if (!employeeName && !driverName) return;

    const eventUpdates: Record<string, string> = {};
    const assignmentUpdates: Record<string, string> = {};
    const stageField = stageLocationProperty(stage);
    if (employeeName) {
      eventUpdates["details.qrData.employeeLocation.address"] = employeeName;
      eventUpdates["details.qrData.employeeLocation.locationText"] = employeeName;
      eventUpdates["location.address"] = employeeName;
      eventUpdates["location.locationText"] = employeeName;
      assignmentUpdates[`${stageField}.address`] = employeeName;
      assignmentUpdates[`${stageField}.locationText`] = employeeName;
      if (stage === "START_PICKUP") {
        assignmentUpdates["pickupLocationData.address"] = employeeName;
        assignmentUpdates["pickupLocationData.locationText"] = employeeName;
      } else if (stage === "START_DROP") {
        assignmentUpdates["dropLocationData.address"] = employeeName;
        assignmentUpdates["dropLocationData.locationText"] = employeeName;
      }
    }
    if (driverName) {
      eventUpdates["details.qrData.driverLocation.address"] = driverName;
      eventUpdates["details.qrData.driverLocation.locationText"] = driverName;
    }

    await Promise.all([
      EmployeeTransportEvent.updateOne({ _id: eventId }, { $set: eventUpdates }),
      RosterAssignment.updateOne(
        { _id: assignmentId, [`${stageField}.timestamp`]: scanTime },
        { $set: assignmentUpdates },
      ),
    ]);
  } catch (error) {
    console.warn("[TRANSPORT_QR] Background location-name lookup failed", { eventId, assignmentId, stage, error });
  }
};

const stageAllowed = (assignment: any, stage: QrStage): boolean => {
  switch (stage) {
    case "START_PICKUP": return !isStageClosed(assignment, stage);
    case "END_PICKUP": return isStageClosed(assignment, "START_PICKUP") && !isStageClosed(assignment, stage);
    case "START_DROP": return isStageClosed(assignment, "END_PICKUP") && !isStageClosed(assignment, stage);
    case "END_DROP": return isStageClosed(assignment, "START_DROP") && !isStageClosed(assignment, stage);
  }
};

const validateAssignmentForQr = async (assignmentId: string, actor: AuthUser) => {
  if (!mongoose.isValidObjectId(assignmentId)) throw new ApiError(400, "Invalid roster assignment.", "INVALID_ASSIGNMENT_ID");
  const assignment = await RosterAssignment.findOne({ _id: assignmentId, status: "ASSIGNED" }).populate("rosterId");
  if (!assignment || (assignment.rosterId as any)?.status !== "PUBLISHED") throw new ApiError(404, "Published roster assignment not found.", "ASSIGNMENT_NOT_FOUND");
  if (actor.role === ROLES.EMPLOYEE && String(assignment.employeeId) !== actor.id) throw new ApiError(403, "This roster assignment belongs to another employee.", "QR_ASSIGNMENT_FORBIDDEN");
  if (actor.role === ROLES.DRIVER && String(assignment.driverId) !== actor.id) throw new ApiError(403, "This QR belongs to a different driver assignment.", "QR_DRIVER_MISMATCH");
  if (!assignment.rosterStatusImported) throw new ApiError(400, "Roster status has not been uploaded for this employee.", "ROSTER_STATUS_NOT_IMPORTED");
  const transportAllowed = requiresTransport(assignment.rosterStatus) || assignment.transportStatus === "CAB_ARRANGED" || Boolean(assignment.exceptionReason?.toLowerCase().includes("cab reassignment approved"));
  if (!transportAllowed) throw new ApiError(400, "Transport is not required for this roster status.", "TRANSPORT_NOT_REQUIRED");
  if (assignment.calledInformed || assignment.transportStatus === "NCNS") throw new ApiError(400, "QR verification is not available after a called/informed exception or NCNS.", "QR_NOT_ALLOWED");
  return assignment;
};

export const issueEmployeeQr = async (assignmentId: string, stage: QrStage, suppliedLocation: LocationCapture, actor: AuthUser) => {
  // The existing expiresAt_1 database index is a regular index. Keep the schema
  // compatible with it and opportunistically remove expired one-time QR records.
  await TransportQrToken.deleteMany({ expiresAt: { $lte: new Date() } });
  if (
    !Number.isFinite(suppliedLocation.latitude) ||
    !Number.isFinite(suppliedLocation.longitude) ||
    suppliedLocation.latitude! < -90 || suppliedLocation.latitude! > 90 ||
    suppliedLocation.longitude! < -180 || suppliedLocation.longitude! > 180
  ) {
    throw new ApiError(400, "Allow location access on your device to open this QR code.", "EMPLOYEE_LOCATION_REQUIRED");
  }
  const assignment = await validateAssignmentForQr(assignmentId, actor);
  await closeExpiredStages(assignment);
  if (!stageAllowed(assignment, stage)) throw new ApiError(400, "This QR stage is not available yet or has already been completed.", "QR_STAGE_NOT_AVAILABLE");
  await assertTripStatusForStage(assignment, stage);
  const now = new Date();
  const scheduledAt = stageDate(assignment, stage);
  const windowStart = scheduledAt.getTime() - STAGE_WINDOW_MS;
  const windowEnd = scheduledAt.getTime() + STAGE_WINDOW_MS;
  if (now.getTime() < windowStart || now.getTime() > windowEnd) {
    throw new ApiError(400, `This QR can only be opened between ${new Date(windowStart).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} and ${new Date(windowEnd).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST.`, "QR_OUTSIDE_STAGE_WINDOW");
  }

  const expiresAt = new Date(Math.min(now.getTime() + QR_LIFETIME_MS, windowEnd));
  const token = crypto.randomBytes(24).toString("base64url");
  const jti = hashQrToken(token);
  const stageInfo = STAGE_INFO[stage];
  const employeeLocation: LocationCapture = {
    latitude: suppliedLocation.latitude,
    longitude: suppliedLocation.longitude,
    accuracy: suppliedLocation.accuracy,
    timestamp: now,
  };
  const employeeLocationName = await reverseGeocode(employeeLocation.latitude!, employeeLocation.longitude!);
  if (employeeLocationName) {
    employeeLocation.address = employeeLocationName;
    employeeLocation.locationText = employeeLocationName;
  }
  const employee = await getTaskManagerUserModel()
    .findById(assignment.employeeId)
    .select("realName username pseudoName")
    .lean();
  const employeeName = employee?.realName || employee?.username || employee?.pseudoName || "Employee";
  await TransportQrToken.create({ jti, assignmentId: assignment._id, employeeId: assignment.employeeId, driverId: assignment.driverId, employeeName, stage, employeeLocation, expiresAt });
  return { token, expiresAt: expiresAt.toISOString(), stage, scheduledAt: scheduledAt.toISOString(), location: assignment[stageInfo.locationField], employeeLocation };
};

const eventTypeForStage = (stage: QrStage) => stage === "START_PICKUP" ? "PICKUP_QR_SCANNED" : stage === "END_PICKUP" ? "END_PICKUP_QR_SCANNED" : stage === "START_DROP" ? "DROP_QR_SCANNED" : "END_DROP_QR_SCANNED";

export const scanTransportQr = async (token: string, suppliedDriverLocation: LocationCapture, actor: AuthUser, ip?: string) => {
  let payload: any;
  let unconsumedTokenRecord: any;
  try {
    payload = jwt.verify(token, env.jwtSecret, { clockTolerance: 0 });
  } catch {
    if (!/^[A-Za-z0-9_-]{32}$/.test(token)) {
      throw new ApiError(400, "This QR is invalid or has expired. Ask the employee to open a new one.", "QR_INVALID_OR_EXPIRED");
    }
    const jti = hashQrToken(token);
    unconsumedTokenRecord = await TransportQrToken.findOne({ jti, consumedAt: null, expiresAt: { $gt: new Date() } });
    if (!unconsumedTokenRecord) throw new ApiError(400, "This QR is invalid or has expired. Ask the employee to open a new one.", "QR_INVALID_OR_EXPIRED");
    payload = {
      type: "TRANSPORT_QR_V1",
      jti,
      assignmentId: String(unconsumedTokenRecord.assignmentId),
      employeeId: String(unconsumedTokenRecord.employeeId),
      employeeName: unconsumedTokenRecord.employeeName,
      stage: unconsumedTokenRecord.stage,
    };
  }
  if (payload.type !== "TRANSPORT_QR_V1" || !payload.jti || !STAGE_INFO[payload.stage as QrStage]) throw new ApiError(400, "This is not a transport QR code.", "QR_INVALID");
  const stage = payload.stage as QrStage;
  const assignment = await validateAssignmentForQr(String(payload.assignmentId), actor);
  await closeExpiredStages(assignment);
  if (String(assignment.employeeId) !== payload.employeeId || !stageAllowed(assignment, stage)) throw new ApiError(400, "This QR does not match the current assignment stage.", "QR_STAGE_MISMATCH");
  const scheduledAt = stageDate(assignment, stage);
  const currentLocation = assignment[STAGE_INFO[stage].locationField];
  if ((payload.scheduledAt && payload.scheduledAt !== scheduledAt.toISOString()) || (payload.location && payload.location !== currentLocation)) throw new ApiError(400, "This QR no longer matches the roster details. Ask the employee to open a fresh code.", "QR_ROSTER_CHANGED");
  if (Math.abs(Date.now() - scheduledAt.getTime()) > STAGE_WINDOW_MS) throw new ApiError(400, "The scheduled window for this QR has closed.", "QR_OUTSIDE_STAGE_WINDOW");

  await assertTripStatusForStage(assignment, stage);

  if (!unconsumedTokenRecord) {
    unconsumedTokenRecord = await TransportQrToken.findOne({
      jti: String(payload.jti),
      assignmentId: assignment._id,
      employeeId: assignment.employeeId,
      driverId: assignment.driverId,
      stage,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
    });
  }
  if (!unconsumedTokenRecord) throw new ApiError(400, "This QR has already been scanned or has expired.", "QR_ALREADY_USED");
  const pendingLocation: LocationCapture = unconsumedTokenRecord.employeeLocation;
  if (typeof pendingLocation?.latitude !== "number" || typeof pendingLocation?.longitude !== "number") throw new ApiError(400, "The QR is missing the employee device location.", "QR_LOCATION_MISSING");
  if (
    !Number.isFinite(suppliedDriverLocation?.latitude) ||
    !Number.isFinite(suppliedDriverLocation?.longitude) ||
    suppliedDriverLocation.latitude! < -90 || suppliedDriverLocation.latitude! > 90 ||
    suppliedDriverLocation.longitude! < -180 || suppliedDriverLocation.longitude! > 180
  ) throw new ApiError(400, "Allow location access on the driver's device to scan this QR.", "DRIVER_LOCATION_REQUIRED");

  const tokenRecord = await TransportQrToken.findOneAndUpdate(
    { jti: String(payload.jti), assignmentId: assignment._id, employeeId: assignment.employeeId, driverId: assignment.driverId, stage, consumedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { consumedAt: new Date() } },
    { new: true },
  );
  if (!tokenRecord) throw new ApiError(400, "This QR has already been scanned or has expired.", "QR_ALREADY_USED");

  const employeeName = payload.employeeName || tokenRecord.employeeName || "Employee";
  const rosterDate = payload.rosterDate || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(assignment.rosterDate);

  const scanTime = new Date();
  const location: LocationCapture = tokenRecord.employeeLocation;
  const driverLocation: LocationCapture = {
    latitude: suppliedDriverLocation.latitude,
    longitude: suppliedDriverLocation.longitude,
    accuracy: suppliedDriverLocation.accuracy,
    timestamp: scanTime,
  };
  const stageLocationField = STAGE_INFO[stage].locationField;
  const scheduledLocation = assignment[stageLocationField];
  const qrData = { employeeId: payload.employeeId, employeeName, rosterDate, stage, scheduledAt: payload.scheduledAt ?? scheduledAt.toISOString(), scheduledLocation: payload.location ?? currentLocation, employeeLocation: location, driverLocation, scannedAt: scanTime.toISOString() };
  if (stage === "START_PICKUP") {
    assignment.pickupStatus = "COMPLETED";
    assignment.pickupTimestamp = scanTime;
    assignment.pickupIp = ip;
    assignment.pickupLocationData = location as any;
    assignment.startPickupLocation = location as any;
  } else if (stage === "END_PICKUP") {
    assignment.endPickupLocation = location as any;
  } else if (stage === "START_DROP") {
    assignment.dropStatus = "COMPLETED";
    assignment.dropTimestamp = scanTime;
    assignment.dropIp = ip;
    assignment.dropLocationData = location as any;
    assignment.startDropLocation = location as any;
  } else {
    assignment.endDropLocation = location as any;
  }
  const pickupStarted = Boolean(assignment.startPickupLocation?.timestamp);
  const dropStarted = Boolean(assignment.startDropLocation?.timestamp);
  const reassignmentInProgress = assignment.transportStatus === "CAB_ARRANGED" && !(pickupStarted && dropStarted);
  assignment.transportStatus = reassignmentInProgress ? "CAB_ARRANGED" : pickupStarted && dropStarted ? "P" : "PENDING";
  await assignment.save();

  const event = await EmployeeTransportEvent.create({
    assignmentId: assignment._id,
    rosterId: (assignment.rosterId as any)._id ?? assignment.rosterId,
    rosterDate: assignment.rosterDate,
    employeeId: assignment.employeeId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
    shiftId: assignment.shiftId,
    tripType: STAGE_INFO[stage].tripType,
    eventType: eventTypeForStage(stage),
    details: { qrData, scheduledLocation },
    location,
    ip,
    createdBy: actor.id,
  });
  const trip = await TripRecord.findOne({
    rosterDate: assignment.rosterDate,
    shiftId: assignment.shiftId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
    tripType: STAGE_INFO[stage].tripType,
  });
  if (trip) {
    await recordTripLocationPoint(trip, driverLocation, {
      pointType: "QR_SCAN",
      assignmentId: assignment._id,
      employeeId: assignment.employeeId,
      employeeName,
      stage,
    });
  }
  void enrichScannedLocationNames(String(event._id), String(assignment._id), stage, scanTime, location, driverLocation);
  await logAudit({ actor, action: eventTypeForStage(stage), entity: "RosterAssignment", entityId: String(assignment._id), newValue: qrData, ip });
  await rebuildDailyTransportRecordForAssignment(String(assignment._id));
  return { stage, assignmentId: String(assignment._id), employeeName, rosterDate, scheduledAt: payload.scheduledAt ?? scheduledAt.toISOString(), scheduledLocation, scannedAt: scanTime.toISOString(), employeeLocation: location, driverLocation };
};
