import mongoose from "mongoose";
import { TripLocationPoint, type TripLocationPointAttrs, type TripLocationPointType } from "../models/TripLocationPoint";
import { TripRecord, type TripRecordAttrs } from "../models/TripRecord";
import { TripTrackingSummary } from "../models/TripTrackingSummary";
import type { LocationCapture } from "../models/RosterAssignment";
import { ApiError } from "../utils/apiError";
import { env } from "../config/env";

const LOCATION_RETENTION_MS = env.gpsRawRetentionSeconds * 1000;

type TripRecordDocument = Pick<TripRecordAttrs, "rosterId" | "rosterDate" | "driverId" | "cabId" | "routeId" | "shiftId" | "tripType" | "endTimestamp"> & { _id: mongoose.Types.ObjectId };

export const recordTripLocationPoint = async (
  trip: TripRecordDocument,
  location: LocationCapture,
  options: {
    pointType: TripLocationPointType;
    assignmentId?: mongoose.Types.ObjectId;
    employeeId?: mongoose.Types.ObjectId;
    employeeName?: string;
    stage?: TripLocationPointAttrs["stage"];
    eventId?: string;
    platform?: "web" | "android" | "ios";
    deviceId?: string;
  },
) => {
  if (typeof location.latitude !== "number" || typeof location.longitude !== "number") return null;
  const recordedAt = location.timestamp ?? new Date();
  return TripLocationPoint.create({
    tripId: trip._id,
    assignmentId: options.assignmentId,
    employeeId: options.employeeId,
    employeeName: options.employeeName,
    rosterId: trip.rosterId,
    rosterDate: trip.rosterDate,
    driverId: trip.driverId,
    cabId: trip.cabId,
    routeId: trip.routeId,
    shiftId: trip.shiftId,
    tripType: trip.tripType,
    pointType: options.pointType,
    stage: options.stage,
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    recordedAt,
    expiresAt: new Date((trip.endTimestamp ?? recordedAt).getTime() + LOCATION_RETENTION_MS),
    eventId: options.eventId,
    platform: options.platform,
    deviceId: options.deviceId,
  });
};

export const retainTripLocationHistoryForAWeekAfterEnd = (tripId: mongoose.Types.ObjectId, endTimestamp: Date) =>
  TripLocationPoint.updateMany(
    { tripId },
    { $set: { expiresAt: new Date(endTimestamp.getTime() + LOCATION_RETENTION_MS) } },
  );

const validTripId = (id: string) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid trip ID.", "INVALID_TRIP_ID");
  return new mongoose.Types.ObjectId(id);
};

const serializePoint = (point: any) => ({
  id: String(point._id),
  latitude: point.latitude,
  longitude: point.longitude,
  accuracy: point.accuracy,
  recordedAt: point.recordedAt,
  pointType: point.pointType,
  stage: point.stage,
  employeeName: point.employeeName,
});

export const listTripLocationPoints = async (tripId: string) => {
  const points = await TripLocationPoint.find({ tripId: validTripId(tripId), expiresAt: { $gt: new Date() } })
    .sort({ recordedAt: 1, _id: 1 })
    .lean();
  return points.map(serializePoint);
};

export const listManagerTripsWithLocations = async (rosterDate?: Date) => {
  const now = new Date();
  const filter: Record<string, unknown> = { expiresAt: { $gt: now } };
  if (rosterDate) {
    const start = new Date(Date.UTC(rosterDate.getUTCFullYear(), rosterDate.getUTCMonth(), rosterDate.getUTCDate()));
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    filter.rosterDate = { $gte: start, $lt: end };
  }
  const pointTripIds = (await TripLocationPoint.distinct("tripId", filter)) as mongoose.Types.ObjectId[];
  const summaryFilter: Record<string, unknown> = { $or: [{ trackingStatus: "active" }, { expiresAt: { $gt: now } }] };
  const tripIdsFromSummaries = await TripTrackingSummary.distinct("tripId", summaryFilter) as mongoose.Types.ObjectId[];
  const tripIds = [...new Map([...pointTripIds, ...tripIdsFromSummaries].map((id) => [String(id), id])).values()];
  if (tripIds.length === 0) return [];
  const tripFilter: Record<string, unknown> = { _id: { $in: tripIds } };
  if (filter.rosterDate) tripFilter.rosterDate = filter.rosterDate;
  return TripRecord.find(tripFilter)
    .populate("driverId", "name phone")
    .populate("cabId", "cabNumber")
    .populate("routeId", "routeCode routeName")
    .populate("shiftId", "shiftName")
    .sort({ startTimestamp: -1 })
    .lean();
};

export const getManagerTripWithLocations = async (tripId: string) => {
  const id = validTripId(tripId);
  const [trip, summary] = await Promise.all([
    TripRecord.findById(id)
      .populate("driverId", "name phone")
      .populate("cabId", "cabNumber")
      .populate("routeId", "routeCode routeName")
      .populate("shiftId", "shiftName")
      .lean(),
    TripTrackingSummary.findOne({ tripId: id, $or: [{ trackingStatus: "active" }, { expiresAt: { $gt: new Date() } }] }).lean(),
  ]);
  const points = summary?.trackingStatus === "completed" ? [] : await listTripLocationPoints(tripId);
  if (!trip || (points.length === 0 && !summary)) throw new ApiError(404, "Trip location history was not found or has expired.", "TRIP_LOCATION_HISTORY_NOT_FOUND");
  const visiblePoints = points.filter((point) => point.pointType === "QR_SCAN").map(serializePoint);
  const routePoints = summary?.finalPath ? [] : points.filter((point) => point.pointType !== "QR_SCAN").map(serializePoint);
  const qrMarkers = summary?.qrMarkers.map((marker, index) => ({ id: `summary-qr-${index}`, latitude: marker.latitude, longitude: marker.longitude, accuracy: marker.accuracy, recordedAt: marker.recordedAt, pointType: "QR_SCAN" as const, stage: marker.stage, employeeName: marker.employeeName })) ?? [];
  const latestPoint = summary?.trackingStatus === "active" && summary.latestLocation ? [{ id: "latest-live", latitude: summary.latestLocation.latitude, longitude: summary.latestLocation.longitude, accuracy: summary.latestLocation.accuracy, recordedAt: summary.latestLocation.recordedAt, pointType: "LOCATION" as const }] : [];
  const merged = [...routePoints, ...visiblePoints, ...qrMarkers, ...latestPoint].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
  return { trip, points: merged, tracking: summary ? { trackingStatus: summary.trackingStatus, routeStatus: summary.routeStatus, routeSource: summary.routeSource, unmatchedPointCount: summary.unmatchedPointCount, movementStatus: summary.movementStatus, latestLocation: summary.latestLocation, heartbeatAt: summary.heartbeatAt, finalPath: summary.finalPath, finalizedAt: summary.finalizedAt, expiresAt: summary.expiresAt } : undefined };
};
