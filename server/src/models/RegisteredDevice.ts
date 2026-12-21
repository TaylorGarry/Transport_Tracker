import mongoose, { Schema } from "mongoose";

export type DeviceStatus = "active" | "revoked" | "replaced";
export interface RegisteredDeviceAttrs {
  accountId: string;
  accountSource: "transport" | "taskmanager";
  employeeId?: string;
  deviceId: string;
  publicKey: string;
  deviceName?: string;
  browser?: string;
  browserVersion?: string;
  operatingSystem?: string;
  deviceType?: "desktop" | "laptop" | "tablet" | "mobile" | "unknown";
  status: DeviceStatus;
  registeredAt: Date;
  lastLoginAt?: Date;
  lastVerifiedAt?: Date;
  replacedAt?: Date;
  replacedBy?: string;
  registrationSource: "self" | "admin";
  registrationVersion: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const schema = new Schema<RegisteredDeviceAttrs>({
  accountId: { type: String, required: true },
  accountSource: { type: String, enum: ["transport", "taskmanager"], required: true },
  employeeId: String,
  deviceId: { type: String, required: true },
  publicKey: { type: String, required: true },
  deviceName: String,
  browser: String,
  browserVersion: String,
  operatingSystem: String,
  deviceType: { type: String, enum: ["desktop", "laptop", "tablet", "mobile", "unknown"] },
  status: { type: String, enum: ["active", "revoked", "replaced"], required: true },
  registeredAt: { type: Date, required: true },
  lastLoginAt: Date,
  lastVerifiedAt: Date,
  replacedAt: Date,
  replacedBy: String,
  registrationSource: { type: String, enum: ["self", "admin"], required: true },
  registrationVersion: { type: Number, required: true, default: 1 },
}, { timestamps: true, collection: "RegisteredDevices" });

// A partial unique index enforces one active registration per account across concurrent writes.
schema.index({ accountId: 1, accountSource: 1 }, { unique: true, partialFilterExpression: { status: "active" } });
schema.index({ deviceId: 1 }, { unique: true });
schema.index({ employeeId: 1 });

export const RegisteredDevice = mongoose.models.RegisteredDevice || mongoose.model<RegisteredDeviceAttrs>("RegisteredDevice", schema);
