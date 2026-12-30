import mongoose, { Schema } from "mongoose";

export type TripLocationPointType = "TRIP_START" | "LOCATION" | "QR_SCAN";
export type TripLocationStage = "START_PICKUP" | "END_PICKUP" | "START_DROP" | "END_DROP";

export interface TripLocationPointAttrs {
  tripId: mongoose.Types.ObjectId;
  assignmentId?: mongoose.Types.ObjectId;
  employeeId?: mongoose.Types.ObjectId;
  employeeName?: string;
  rosterId: mongoose.Types.ObjectId;
  rosterDate: Date;
  driverId: mongoose.Types.ObjectId;
  cabId: mongoose.Types.ObjectId;
  routeId: mongoose.Types.ObjectId;
  shiftId: mongoose.Types.ObjectId;
  tripType: "PICKUP" | "DROP";
  pointType: TripLocationPointType;
  stage?: TripLocationStage;
  latitude: number;
  longitude: number;
  accuracy?: number;
  recordedAt: Date;
  expiresAt: Date;
  eventId?: string;
  platform?: "web" | "android" | "ios";
  deviceId?: string;
}

const tripLocationPointSchema = new Schema<TripLocationPointAttrs>(
  {
    tripId: { type: Schema.Types.ObjectId, ref: "TripRecord", required: true },
    assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment" },
    employeeId: { type: Schema.Types.ObjectId },
    employeeName: { type: String, trim: true },
    rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true },
    rosterDate: { type: Date, required: true },
    driverId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    cabId: { type: Schema.Types.ObjectId, ref: "Cab", required: true },
    routeId: { type: Schema.Types.ObjectId, ref: "TransportRoute", required: true },
    shiftId: { type: Schema.Types.ObjectId, ref: "Shift", required: true },
    tripType: { type: String, enum: ["PICKUP", "DROP"], required: true },
    pointType: { type: String, enum: ["TRIP_START", "LOCATION", "QR_SCAN"], required: true },
    stage: { type: String, enum: ["START_PICKUP", "END_PICKUP", "START_DROP", "END_DROP"] },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    accuracy: { type: Number, min: 0 },
    recordedAt: { type: Date, required: true, index: true },
    expiresAt: { type: Date, required: true },
    eventId: { type: String, trim: true },
    platform: { type: String, enum: ["web", "android", "ios"] },
    deviceId: { type: String, trim: true, maxlength: 128 },
  },
  { versionKey: false },
);

tripLocationPointSchema.index({ tripId: 1, recordedAt: 1 });
tripLocationPointSchema.index({ rosterDate: 1, expiresAt: 1, tripId: 1 });
tripLocationPointSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
tripLocationPointSchema.index({ tripId: 1, eventId: 1 }, { unique: true, partialFilterExpression: { eventId: { $type: "string" } } });

export const TripLocationPoint = mongoose.model<TripLocationPointAttrs>("TripLocationPoint", tripLocationPointSchema);
