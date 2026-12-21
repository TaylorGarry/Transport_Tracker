import mongoose, { Schema } from "mongoose";

const schema = new Schema({
  accountId: { type: String, required: true, index: true },
  accountSource: { type: String, enum: ["transport", "taskmanager"], required: true },
  employeeId: String,
  action: { type: String, enum: ["registered", "replacement_requested", "replacement_approved", "revoked"], required: true },
  previousDevice: Schema.Types.Mixed,
  newDevice: Schema.Types.Mixed,
  actorId: String,
  actorName: String,
  reason: { type: String, required: true },
  authorizationExpiresAt: Date,
  authorizationHash: String,
  authorizationAttempts: { type: Number, default: 0 },
  authorizationLockedAt: Date,
  consumedAt: Date,
  createdAt: { type: Date, default: Date.now, immutable: true },
}, { collection: "DeviceRegistrationHistory", versionKey: false });

schema.index({ authorizationHash: 1 }, { unique: true, sparse: true });
schema.index({ accountId: 1, accountSource: 1, createdAt: -1 });

export const DeviceRegistrationHistory = mongoose.models.DeviceRegistrationHistory || mongoose.model("DeviceRegistrationHistory", schema);
