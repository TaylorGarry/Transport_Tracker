import mongoose, { Schema } from "mongoose";

export type RosterEmailType = "ROSTER_PUBLISHED" | "ROSTER_UPDATED";
export type EmailStatus = "PENDING" | "SENT" | "FAILED";

export interface EmailLogAttrs {
  employeeId: mongoose.Types.ObjectId;
  rosterId: mongoose.Types.ObjectId;
  assignmentId: mongoose.Types.ObjectId;
  recipient: string;
  type: RosterEmailType;
  status: EmailStatus;
  sentAt?: Date;
  failureReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const emailLogSchema = new Schema<EmailLogAttrs>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true, index: true },
    assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment", required: true, index: true },
    recipient: { type: String, required: true, trim: true, lowercase: true, index: true },
    type: { type: String, enum: ["ROSTER_PUBLISHED", "ROSTER_UPDATED"], required: true, index: true },
    status: { type: String, enum: ["PENDING", "SENT", "FAILED"], default: "PENDING", index: true },
    sentAt: Date,
    failureReason: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false },
);

emailLogSchema.index({ rosterId: 1, assignmentId: 1, type: 1 });

export const EmailLog = mongoose.model<EmailLogAttrs>("EmailLog", emailLogSchema);
