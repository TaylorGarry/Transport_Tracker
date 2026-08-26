import mongoose, { Schema } from "mongoose";

export type TripType = "PICKUP" | "DROP";
export type TripStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface TripRecordAttrs {
  rosterId: mongoose.Types.ObjectId;
  rosterDate: Date;
  shiftId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  cabId: mongoose.Types.ObjectId;
  routeId: mongoose.Types.ObjectId;
  tripType: TripType;
  status: TripStatus;
  startTimestamp?: Date;
  endTimestamp?: Date;
  startIp?: string;
  endIp?: string;
  employeeEvents: mongoose.Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const tripRecordSchema = new Schema<TripRecordAttrs>(
  {
    rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true, index: true },
    rosterDate: { type: Date, required: true, index: true },
    shiftId: { type: Schema.Types.ObjectId, ref: "Shift", required: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    cabId: { type: Schema.Types.ObjectId, ref: "Cab", required: true, index: true },
    routeId: { type: Schema.Types.ObjectId, ref: "TransportRoute", required: true, index: true },
    tripType: { type: String, enum: ["PICKUP", "DROP"], required: true, index: true },
    status: { type: String, enum: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"], default: "NOT_STARTED", index: true },
    startTimestamp: Date,
    endTimestamp: Date,
    startIp: { type: String, trim: true },
    endIp: { type: String, trim: true },
    employeeEvents: [{ type: Schema.Types.ObjectId, ref: "EmployeeTransportEvent" }],
  },
  { timestamps: true, versionKey: false },
);

tripRecordSchema.index({ rosterDate: 1, shiftId: 1, driverId: 1, cabId: 1, routeId: 1, tripType: 1 }, { unique: true });

export const TripRecord = mongoose.model<TripRecordAttrs>("TripRecord", tripRecordSchema);
