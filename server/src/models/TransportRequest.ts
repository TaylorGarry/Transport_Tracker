import mongoose, { Schema } from "mongoose";

export type TransportRequestType = "CAB_REASSIGNMENT" | "CAB_ARRANGEMENT" | "PICKUP_DISCONTINUATION";
export type TransportRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "ARRANGED" | "CANCELLED";

export interface TransportRequestAttrs {
  requestType: TransportRequestType;
  status: TransportRequestStatus;
  employeeId: mongoose.Types.ObjectId;
  assignmentId: mongoose.Types.ObjectId;
  rosterId: mongoose.Types.ObjectId;
  rosterDate: Date;
  reason: string;
  comment?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  reviewComment?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const transportRequestSchema = new Schema<TransportRequestAttrs>(
  {
    requestType: { type: String, enum: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"], required: true, index: true },
    status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED", "ARRANGED", "CANCELLED"], default: "PENDING", index: true },
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment", required: true, index: true },
    rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true, index: true },
    rosterDate: { type: Date, required: true, index: true },
    reason: { type: String, required: true, trim: true },
    comment: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", index: true },
    reviewedAt: Date,
    reviewComment: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false },
);

transportRequestSchema.index({ employeeId: 1, assignmentId: 1, requestType: 1, status: 1 });

export const TransportRequest = mongoose.model<TransportRequestAttrs>("TransportRequest", transportRequestSchema);
