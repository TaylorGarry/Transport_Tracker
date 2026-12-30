import mongoose, { Schema } from "mongoose";

export type TrackingStatus = "active" | "finalizing" | "retry_pending" | "completed" | "failed";
export type MovementStatus = "moving" | "stationary" | "unknown";
export type RouteStatus = "pending" | "processing" | "matched" | "partial" | "raw_unmatched" | "failed";
export type FinalPath = { type: "LineString"; coordinates: [number, number][] } | { type: "MultiLineString"; coordinates: [number, number][][] };

export interface TripTrackingSummaryAttrs {
  tripId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  vehicleId: mongoose.Types.ObjectId;
  trackingStatus: TrackingStatus;
  movementStatus: MovementStatus;
  latestLocation?: { latitude: number; longitude: number; accuracy?: number; recordedAt: Date };
  heartbeatAt?: Date;
  finalPath?: FinalPath;
  routeStatus?: RouteStatus;
  routeSource?: "valhalla_trace_attributes" | "osrm_match" | "raw_unmatched";
  unmatchedPointCount?: number;
  qrMarkers: Array<{ latitude: number; longitude: number; accuracy?: number; recordedAt: Date; stage?: string; employeeName?: string }>;
  startedAt: Date;
  completedAt?: Date;
  finalizedAt?: Date;
  expiresAt?: Date;
  finalizationError?: string;
  lowMovementCount: number;
  lastEventId?: string;
  finalizationLockUntil?: Date;
}

const summarySchema = new Schema<TripTrackingSummaryAttrs>({
  tripId: { type: Schema.Types.ObjectId, ref: "TripRecord", required: true, unique: true },
  driverId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  vehicleId: { type: Schema.Types.ObjectId, ref: "Cab", required: true, index: true },
  trackingStatus: { type: String, enum: ["active", "finalizing", "retry_pending", "completed", "failed"], required: true, index: true },
  movementStatus: { type: String, enum: ["moving", "stationary", "unknown"], default: "unknown" },
  latestLocation: { latitude: Number, longitude: Number, accuracy: Number, recordedAt: Date },
  heartbeatAt: Date,
  finalPath: { type: { type: String, enum: ["LineString", "MultiLineString"] }, coordinates: Schema.Types.Mixed },
  routeStatus: { type: String, enum: ["pending", "processing", "matched", "partial", "raw_unmatched", "failed"] },
  routeSource: { type: String, enum: ["valhalla_trace_attributes", "osrm_match", "raw_unmatched"] },
  unmatchedPointCount: { type: Number, min: 0 },
  qrMarkers: [{ latitude: Number, longitude: Number, accuracy: Number, recordedAt: Date, stage: String, employeeName: String }],
  startedAt: { type: Date, required: true },
  completedAt: Date,
  finalizedAt: Date,
  expiresAt: Date,
  finalizationError: String,
  lowMovementCount: { type: Number, default: 0 },
  lastEventId: String,
  finalizationLockUntil: Date,
}, { timestamps: true, versionKey: false });

summarySchema.index({ trackingStatus: 1, completedAt: 1 });
summarySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const TripTrackingSummary = mongoose.model<TripTrackingSummaryAttrs>("TripTrackingSummary", summarySchema);
