import mongoose, { Schema } from "mongoose";
import type { LocationCapture } from "./RosterAssignment";

export type QrStage = "START_PICKUP" | "END_PICKUP" | "START_DROP" | "END_DROP";

export interface TransportQrTokenAttrs {
  jti: string;
  assignmentId: mongoose.Types.ObjectId;
  employeeId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  employeeName?: string;
  stage: QrStage;
  employeeLocation: LocationCapture;
  expiresAt: Date;
  consumedAt?: Date;
}

const transportQrTokenSchema = new Schema<TransportQrTokenAttrs>(
  {
    jti: { type: String, required: true, unique: true },
    assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment", required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, required: true },
    driverId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    employeeName: { type: String, trim: true },
    stage: { type: String, enum: ["START_PICKUP", "END_PICKUP", "START_DROP", "END_DROP"], required: true },
    employeeLocation: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: { type: Date, required: true },
    },
    expiresAt: { type: Date, required: true, index: true },
    consumedAt: Date,
  },
  { timestamps: true, versionKey: false },
);

export const TransportQrToken = mongoose.model<TransportQrTokenAttrs>("TransportQrToken", transportQrTokenSchema);
