import mongoose, { Schema } from "mongoose";

const schema = new Schema({
  challengeHash: { type: String, required: true, unique: true },
  nonce: { type: String, required: true },
  accountId: { type: String, required: true },
  accountSource: { type: String, enum: ["transport", "taskmanager"], required: true },
  role: { type: String, required: true },
  user: { type: Schema.Types.Mixed, required: true },
  purpose: { type: String, enum: ["login", "registration"], required: true },
  deviceId: String,
  replacementAuthorizationId: { type: Schema.Types.ObjectId, ref: "DeviceRegistrationHistory" },
  expiresAt: { type: Date, required: true, expires: 0 },
  consumedAt: Date,
}, { timestamps: true, collection: "DeviceAuthChallenges" });

export const DeviceAuthChallenge = mongoose.models.DeviceAuthChallenge || mongoose.model("DeviceAuthChallenge", schema);
