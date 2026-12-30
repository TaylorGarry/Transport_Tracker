import mongoose, { type HydratedDocument, Schema } from "mongoose";

export type RosterAssignmentStatus = "ASSIGNED" | "CANCELLED";
export type RosterDailyStatus =
  | "P"
  | "WO"
  | "L"
  | "NCNS"
  | "UL"
  | "LWP"
  | "BL"
  | "H"
  | "LWD"
  | "HD"
  | "OT"
  | "FWO"
  | "EXIT"
  | "SELF"
  | "DID_NOT_BOARD"
  | "CAB_MOVED"
  | "NO_CHANGE";
export type TransportStatus = "PENDING" | RosterDailyStatus | "CAB_ARRANGED";
export type TripLegStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "NOT_REQUIRED" | "SKIPPED";
export type OtpStatus = "NOT_GENERATED" | "GENERATED" | "VERIFIED" | "FAILED" | "NOT_REQUIRED";

export interface RosterAssignmentAttrs {
  rosterId: mongoose.Types.ObjectId;
  rosterDate: Date;
  employeeId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  cabId: mongoose.Types.ObjectId;
  routeId: mongoose.Types.ObjectId;
  shiftId: mongoose.Types.ObjectId;
  pickupLocation: string;
  shiftStartDateTime: Date;
  shiftEndDateTime: Date;
  pickupDateTime: Date;
  dropLocation: string;
  dropDateTime: Date;
  startDropDateTime?: Date;
  endDropDateTime?: Date;
  rosterStatus: RosterDailyStatus;
  originalRosterStatus?: string;
  rosterStatusImported: boolean;
  transportStatus: TransportStatus;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupStatus: TripLegStatus;
  dropStatus: TripLegStatus;
  pickupOtpStatus: OtpStatus;
  dropOtpStatus: OtpStatus;
  calledInformed: boolean;
  calledInformedAt?: Date;
  calledInformedBy?: mongoose.Types.ObjectId;
  pickupTimestamp?: Date;
  dropTimestamp?: Date;
  ncnsTimestamp?: Date;
  pickupIp?: string;
  dropIp?: string;
  pickupLocationData?: LocationCapture;
  dropLocationData?: LocationCapture;
  startPickupLocation?: LocationCapture;
  endPickupLocation?: LocationCapture;
  startDropLocation?: LocationCapture;
  endDropLocation?: LocationCapture;
  liveDriverLocation?: LocationCapture;
  liveTrackingStage?: "PICKUP" | "DROP";
  liveMovementStatus?: "moving" | "stationary" | "unknown";
  transportInstructions?: string;
  status: RosterAssignmentStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LocationCapture {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationText?: string;
  address?: string;
  timestamp?: Date;
}

export interface RosterAssignmentRecord {
  id: string;
  rosterId: string;
  rosterDate: Date;
  employeeId: string;
  driverId: string;
  cabId: string;
  routeId: string;
  shiftId: string;
  pickupLocation: string;
  shiftStartDateTime: Date;
  shiftEndDateTime: Date;
  pickupDateTime: Date;
  dropLocation: string;
  dropDateTime: Date;
  startDropDateTime?: Date;
  endDropDateTime?: Date;
  rosterStatus: RosterDailyStatus;
  originalRosterStatus?: string;
  rosterStatusImported: boolean;
  transportStatus: TransportStatus;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupStatus: TripLegStatus;
  dropStatus: TripLegStatus;
  pickupOtpStatus: OtpStatus;
  dropOtpStatus: OtpStatus;
  calledInformed: boolean;
  calledInformedAt?: Date;
  calledInformedBy?: string;
  pickupTimestamp?: Date;
  dropTimestamp?: Date;
  ncnsTimestamp?: Date;
  pickupIp?: string;
  dropIp?: string;
  pickupLocationData?: LocationCapture;
  dropLocationData?: LocationCapture;
  startPickupLocation?: LocationCapture;
  endPickupLocation?: LocationCapture;
  startDropLocation?: LocationCapture;
  endDropLocation?: LocationCapture;
  liveDriverLocation?: LocationCapture;
  liveTrackingStage?: "PICKUP" | "DROP";
  transportInstructions?: string;
  status: RosterAssignmentStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

interface RosterAssignmentMethods {
  toRosterAssignment(): RosterAssignmentRecord;
}

export type RosterAssignmentDocument = HydratedDocument<RosterAssignmentAttrs, RosterAssignmentMethods>;

type RosterAssignmentModel = mongoose.Model<RosterAssignmentAttrs, object, RosterAssignmentMethods>;

const rosterAssignmentSchema = new Schema<RosterAssignmentAttrs, RosterAssignmentModel, RosterAssignmentMethods>(
  {
    rosterId: {
      type: Schema.Types.ObjectId,
      ref: "WeeklyRoster",
      required: true,
      index: true,
    },
    rosterDate: {
      type: Date,
      required: true,
      index: true,
    },
    employeeId: {
  type: Schema.Types.ObjectId,
  required: true,
  index: true,
},
    driverId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    cabId: {
      type: Schema.Types.ObjectId,
      ref: "Cab",
      required: true,
      index: true,
    },
    routeId: {
      type: Schema.Types.ObjectId,
      ref: "TransportRoute",
      required: true,
      index: true,
    },
    shiftId: {
      type: Schema.Types.ObjectId,
      ref: "Shift",
      required: true,
      index: true,
    },
    pickupLocation: {
      type: String,
      required: true,
      trim: true,
    },
    shiftStartDateTime: {
      type: Date,
      required: true,
      index: true,
    },
    shiftEndDateTime: {
      type: Date,
      required: true,
      index: true,
    },
    pickupDateTime: {
      type: Date,
      required: true,
      index: true,
    },
    dropLocation: {
      type: String,
      required: true,
      trim: true,
    },
    dropDateTime: {
      type: Date,
      required: true,
      index: true,
    },
    startDropDateTime: {
      type: Date,
      index: true,
    },
    endDropDateTime: {
      type: Date,
      index: true,
    },
    rosterStatus: {
      type: String,
      enum: ["P", "WO", "L", "NCNS", "UL", "LWP", "BL", "H", "LWD", "HD", "OT", "FWO", "EXIT", "SELF", "DID_NOT_BOARD", "CAB_MOVED", "NO_CHANGE"],
      default: "P",
      index: true,
    },
    originalRosterStatus: {
      type: String,
      trim: true,
    },
    rosterStatusImported: {
      type: Boolean,
      default: false,
      index: true,
    },
    transportStatus: {
      type: String,
      enum: ["PENDING", "P", "WO", "L", "NCNS", "UL", "LWP", "BL", "H", "LWD", "HD", "OT", "FWO", "EXIT", "SELF", "DID_NOT_BOARD", "CAB_MOVED", "NO_CHANGE", "CAB_ARRANGED"],
      default: "PENDING",
      index: true,
    },
    exceptionReason: {
      type: String,
      trim: true,
    },
    exceptionComment: {
      type: String,
      trim: true,
    },
    pickupStatus: {
      type: String,
      enum: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "NOT_REQUIRED", "SKIPPED"],
      default: "NOT_STARTED",
      index: true,
    },
    dropStatus: {
      type: String,
      enum: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "NOT_REQUIRED", "SKIPPED"],
      default: "NOT_STARTED",
      index: true,
    },
    pickupOtpStatus: {
      type: String,
      enum: ["NOT_GENERATED", "GENERATED", "VERIFIED", "FAILED", "NOT_REQUIRED"],
      default: "NOT_GENERATED",
      index: true,
    },
    dropOtpStatus: {
      type: String,
      enum: ["NOT_GENERATED", "GENERATED", "VERIFIED", "FAILED", "NOT_REQUIRED"],
      default: "NOT_GENERATED",
      index: true,
    },
    calledInformed: {
      type: Boolean,
      default: false,
      index: true,
    },
    calledInformedAt: Date,
    calledInformedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    pickupTimestamp: Date,
    dropTimestamp: Date,
    ncnsTimestamp: Date,
    pickupIp: {
      type: String,
      trim: true,
    },
    dropIp: {
      type: String,
      trim: true,
    },
    pickupLocationData: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: Date,
    },
    dropLocationData: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: Date,
    },
    startPickupLocation: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: Date,
    },
    endPickupLocation: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: Date,
    },
    startDropLocation: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: Date,
    },
    endDropLocation: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      locationText: { type: String, trim: true },
      address: { type: String, trim: true },
      timestamp: Date,
    },
    liveDriverLocation: {
      latitude: Number, longitude: Number, accuracy: Number,
      timestamp: Date,
    },
    liveTrackingStage: { type: String, enum: ["PICKUP", "DROP"] },
    liveMovementStatus: { type: String, enum: ["moving", "stationary", "unknown"] },
    transportInstructions: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["ASSIGNED", "CANCELLED"],
      default: "ASSIGNED",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

rosterAssignmentSchema.index({ rosterId: 1, rosterDate: 1, employeeId: 1 }, { unique: true });
rosterAssignmentSchema.index({ rosterId: 1, driverId: 1, cabId: 1, routeId: 1, shiftId: 1 });
rosterAssignmentSchema.index({ rosterDate: 1, driverId: 1, transportStatus: 1 });

rosterAssignmentSchema.methods.toRosterAssignment = function toRosterAssignment(): RosterAssignmentRecord {
  return {
    id: this._id.toString(),
    rosterId: this.rosterId.toString(),
    rosterDate: this.rosterDate,
    employeeId: this.employeeId.toString(),
    driverId: this.driverId.toString(),
    cabId: this.cabId.toString(),
    routeId: this.routeId.toString(),
    shiftId: this.shiftId.toString(),
    pickupLocation: this.pickupLocation,
    shiftStartDateTime: this.shiftStartDateTime,
    shiftEndDateTime: this.shiftEndDateTime,
    pickupDateTime: this.pickupDateTime,
    dropLocation: this.dropLocation,
    dropDateTime: this.dropDateTime,
    startDropDateTime: this.startDropDateTime,
    endDropDateTime: this.endDropDateTime,
    rosterStatus: this.rosterStatus,
    originalRosterStatus: this.originalRosterStatus,
    rosterStatusImported: this.rosterStatusImported,
    transportStatus: this.transportStatus,
    exceptionReason: this.exceptionReason,
    exceptionComment: this.exceptionComment,
    pickupStatus: this.pickupStatus,
    dropStatus: this.dropStatus,
    pickupOtpStatus: this.pickupOtpStatus,
    dropOtpStatus: this.dropOtpStatus,
    calledInformed: this.calledInformed,
    calledInformedAt: this.calledInformedAt,
    calledInformedBy: this.calledInformedBy?.toString(),
    pickupTimestamp: this.pickupTimestamp,
    dropTimestamp: this.dropTimestamp,
    ncnsTimestamp: this.ncnsTimestamp,
    pickupIp: this.pickupIp,
    dropIp: this.dropIp,
    pickupLocationData: this.pickupLocationData,
    dropLocationData: this.dropLocationData,
    startPickupLocation: this.startPickupLocation,
    endPickupLocation: this.endPickupLocation,
    startDropLocation: this.startDropLocation,
    endDropLocation: this.endDropLocation,
    liveDriverLocation: this.liveDriverLocation,
    liveTrackingStage: this.liveTrackingStage,
    transportInstructions: this.transportInstructions,
    status: this.status,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const RosterAssignment = mongoose.model<RosterAssignmentAttrs, RosterAssignmentModel>(
  "RosterAssignment",
  rosterAssignmentSchema,
);
