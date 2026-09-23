import mongoose, { Schema } from "mongoose";

export interface DailyTransportEmployeeSnapshot {
  assignmentId: mongoose.Types.ObjectId;
  employeeId: mongoose.Types.ObjectId;
  rosterStatus: string;
  transportStatus: string;
  pickupStatus: string;
  dropStatus: string;
  pickupOtpStatus: string;
  dropOtpStatus: string;
  calledInformed: boolean;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupTimestamp?: Date;
  dropTimestamp?: Date;
  ncnsTimestamp?: Date;
}

export interface DailyTransportRecordAttrs {
  rosterId: mongoose.Types.ObjectId;
  rosterDate: Date;
  shiftId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  cabId: mongoose.Types.ObjectId;
  routeId: mongoose.Types.ObjectId;
  employees: DailyTransportEmployeeSnapshot[];
  statusCounts: Record<string, number>;
  createdAt?: Date;
  updatedAt?: Date;
}

const dailyTransportEmployeeSchema = new Schema<DailyTransportEmployeeSnapshot>(
  {
    assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment", required: true },
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    rosterStatus: { type: String, required: true },
    transportStatus: { type: String, required: true },
    pickupStatus: { type: String, required: true },
    dropStatus: { type: String, required: true },
    pickupOtpStatus: { type: String, required: true },
    dropOtpStatus: { type: String, required: true },
    calledInformed: { type: Boolean, required: true },
    exceptionReason: { type: String, trim: true },
    exceptionComment: { type: String, trim: true },
    pickupTimestamp: Date,
    dropTimestamp: Date,
    ncnsTimestamp: Date,
  },
  { _id: false },
);

const dailyTransportRecordSchema = new Schema<DailyTransportRecordAttrs>(
  {
    rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true, index: true },
    rosterDate: { type: Date, required: true, index: true },
    shiftId: { type: Schema.Types.ObjectId, ref: "Shift", required: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    cabId: { type: Schema.Types.ObjectId, ref: "Cab", required: true, index: true },
    routeId: { type: Schema.Types.ObjectId, ref: "TransportRoute", required: true, index: true },
    employees: [dailyTransportEmployeeSchema],
    statusCounts: { type: Map, of: Number, default: {} },
  },
  { timestamps: true, versionKey: false },
);

dailyTransportRecordSchema.index({ rosterDate: 1, shiftId: 1, driverId: 1, cabId: 1, routeId: 1 }, { unique: true });

export const DailyTransportRecord = mongoose.model<DailyTransportRecordAttrs>(
  "DailyTransportRecord",
  dailyTransportRecordSchema,
);
