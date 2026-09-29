import mongoose, { type HydratedDocument, Schema } from "mongoose";

export interface CabAttrs {
  cabNumber: string;
  registrationNumber: string;
  capacity: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CabRecord {
  id: string;
  cabNumber: string;
  registrationNumber: string;
  capacity: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CabMethods {
  toCab(): CabRecord;
}

export type CabDocument = HydratedDocument<CabAttrs, CabMethods>;

type CabModel = mongoose.Model<CabAttrs, object, CabMethods>;

const cabSchema = new Schema<CabAttrs, CabModel, CabMethods>(
  {
    cabNumber: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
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

cabSchema.index({ cabNumber: "text", registrationNumber: "text" });

cabSchema.methods.toCab = function toCab(): CabRecord {
  return {
    id: this._id.toString(),
    cabNumber: this.cabNumber,
    registrationNumber: this.registrationNumber,
    capacity: this.capacity,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Cab = mongoose.model<CabAttrs, CabModel>("Cab", cabSchema);
