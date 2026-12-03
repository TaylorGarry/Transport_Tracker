import mongoose, { Schema } from "mongoose";

export type EmployeeTransportEventType =
  | "OTP_GENERATED"
  | "OTP_VERIFIED"
  | "OTP_FAILED"
  | "PICKUP_QR_SCANNED"
  | "END_PICKUP_QR_SCANNED"
  | "DROP_QR_SCANNED"
  | "END_DROP_QR_SCANNED"
  | "EMPLOYEE_INFORMED"
  | "NCNS_CREATED"
  | "NCNS_CORRECTED"
  | "STATUS_CHANGED";

export interface TransportLocationSnapshot {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationText?: string;
  address?: string;
  timestamp?: Date;
}

export interface EmployeeTransportEventAttrs {
  assignmentId: mongoose.Types.ObjectId;
  rosterId: mongoose.Types.ObjectId;
  rosterDate: Date;
  employeeId: mongoose.Types.ObjectId;
  driverId?: mongoose.Types.ObjectId;
  cabId?: mongoose.Types.ObjectId;
  routeId?: mongoose.Types.ObjectId;
  shiftId?: mongoose.Types.ObjectId;
  tripId?: mongoose.Types.ObjectId;
  tripType?: "PICKUP" | "DROP";
  eventType: EmployeeTransportEventType;
  details?: unknown;
  location?: TransportLocationSnapshot;
  ip?: string;
  createdBy?: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const locationSchema = new Schema<TransportLocationSnapshot>(
  {
    latitude: Number,
    longitude: Number,
    accuracy: Number,
    locationText: { type: String, trim: true },
    address: { type: String, trim: true },
    timestamp: Date,
  },
  { _id: false },
);

const employeeTransportEventSchema = new Schema<EmployeeTransportEventAttrs>(
  {
    assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment", required: true, index: true },
    rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true, index: true },
    rosterDate: { type: Date, required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, required: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    cabId: { type: Schema.Types.ObjectId, ref: "Cab", index: true },
    routeId: { type: Schema.Types.ObjectId, ref: "TransportRoute", index: true },
    shiftId: { type: Schema.Types.ObjectId, ref: "Shift", index: true },
    tripId: { type: Schema.Types.ObjectId, ref: "TripRecord", index: true },
    tripType: { type: String, enum: ["PICKUP", "DROP"], index: true },
    eventType: {
      type: String,
      enum: ["OTP_GENERATED", "OTP_VERIFIED", "OTP_FAILED", "PICKUP_QR_SCANNED", "END_PICKUP_QR_SCANNED", "DROP_QR_SCANNED", "END_DROP_QR_SCANNED", "EMPLOYEE_INFORMED", "NCNS_CREATED", "NCNS_CORRECTED", "STATUS_CHANGED"],
      required: true,
      index: true,
    },
    details: Schema.Types.Mixed,
    location: locationSchema,
    ip: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", index: true },
  },
  { timestamps: true, versionKey: false },
);

employeeTransportEventSchema.index({ rosterDate: 1, driverId: 1, eventType: 1 });

export const EmployeeTransportEvent = mongoose.model<EmployeeTransportEventAttrs>(
  "EmployeeTransportEvent",
  employeeTransportEventSchema,
);
