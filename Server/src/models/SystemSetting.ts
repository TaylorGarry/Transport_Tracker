import mongoose, { Schema } from "mongoose";

export interface SystemSettingAttrs {
  key: string;
  value: unknown;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const systemSettingSchema = new Schema<SystemSettingAttrs>(
  {
    key: { type: String, required: true, unique: true, trim: true, index: true },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, versionKey: false },
);

export const SystemSetting = mongoose.model<SystemSettingAttrs>("SystemSetting", systemSettingSchema);
