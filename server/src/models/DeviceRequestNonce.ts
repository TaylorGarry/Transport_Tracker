import mongoose, { Schema } from "mongoose";

const schema = new Schema({ nonce: { type: String, required: true, unique: true }, expiresAt: { type: Date, required: true, expires: 0 } }, { collection: "DeviceRequestNonces", versionKey: false });
export const DeviceRequestNonce = mongoose.models.DeviceRequestNonce || mongoose.model("DeviceRequestNonce", schema);
