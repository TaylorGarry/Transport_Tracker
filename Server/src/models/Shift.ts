import mongoose, { type HydratedDocument, Schema } from "mongoose";

export interface ShiftAttrs {
  shiftName: string;
  shiftCode: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ShiftRecord {
  id: string;
  shiftName: string;
  shiftCode: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface ShiftMethods {
  toShift(): ShiftRecord;
}

export type ShiftDocument = HydratedDocument<ShiftAttrs, ShiftMethods>;

type ShiftModel = mongoose.Model<ShiftAttrs, object, ShiftMethods>;

const shiftSchema = new Schema<ShiftAttrs, ShiftModel, ShiftMethods>(
  {
    shiftName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    shiftCode: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
    },
    isOvernight: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

shiftSchema.index({ shiftName: "text", shiftCode: "text", startTime: "text", endTime: "text" });

shiftSchema.methods.toShift = function toShift(): ShiftRecord {
  return {
    id: this._id.toString(),
    shiftName: this.shiftName,
    shiftCode: this.shiftCode,
    startTime: this.startTime,
    endTime: this.endTime,
    isOvernight: this.isOvernight,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Shift = mongoose.model<ShiftAttrs, ShiftModel>("Shift", shiftSchema);
