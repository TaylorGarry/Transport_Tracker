import mongoose from "mongoose";
import { TripLocationPoint, type TripLocationPointAttrs, type TripLocationPointType } from "../models/TripLocationPoint";
import { TripRecord, type TripRecordAttrs } from "../models/TripRecord";
import type { LocationCapture } from "../models/RosterAssignment";
import { ApiError } from "../utils/apiError";

const LOCATION_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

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
  const tripIds = (await TripLocationPoint.distinct("tripId", filter)) as mongoose.Types.ObjectId[];
  if (tripIds.length === 0) return [];
  return TripRecord.find({ _id: { $in: tripIds } })
    .populate("driverId", "name phone")
    .populate("cabId", "cabNumber")
    .populate("routeId", "routeCode routeName")
    .populate("shiftId", "shiftName")
    .sort({ startTimestamp: -1 })
    .lean();
};

export const getManagerTripWithLocations = async (tripId: string) => {
  const id = validTripId(tripId);
  const [trip, points] = await Promise.all([
    TripRecord.findById(id)
      .populate("driverId", "name phone")
      .populate("cabId", "cabNumber")
      .populate("routeId", "routeCode routeName")
      .populate("shiftId", "shiftName")
      .lean(),
    listTripLocationPoints(tripId),
  ]);
  if (!trip || points.length === 0) throw new ApiError(404, "Trip location history was not found or has expired.", "TRIP_LOCATION_HISTORY_NOT_FOUND");
  return { trip, points: points.map(serializePoint) };
};
