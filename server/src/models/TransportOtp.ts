// import mongoose, { Schema } from "mongoose";

// export type TransportOtpStatus = "ACTIVE" | "VERIFIED" | "EXPIRED" | "CANCELLED" | "LOCKED";
// export type TransportOtpPurpose = "START" | "END";

// export interface TransportOtpAttrs {
//   assignmentId: mongoose.Types.ObjectId;
//   rosterId: mongoose.Types.ObjectId;
//   employeeId: mongoose.Types.ObjectId;
//   driverId: mongoose.Types.ObjectId;
//   tripType: "PICKUP" | "DROP";
//   otpPurpose: TransportOtpPurpose;
//   otpHash: string;
//   expiresAt: Date;
//   attempts: number;
//   maxAttempts: number;
//   status: TransportOtpStatus;
//   verifiedAt?: Date;
//   createdAt?: Date;
//   updatedAt?: Date;
// }

// const transportOtpSchema = new Schema<TransportOtpAttrs>(
//   {
//     assignmentId: { type: Schema.Types.ObjectId, ref: "RosterAssignment", required: true, index: true },
//     rosterId: { type: Schema.Types.ObjectId, ref: "WeeklyRoster", required: true, index: true },
//     employeeId: { type: Schema.Types.ObjectId, required: true, index: true },
//     driverId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
//     tripType: { type: String, enum: ["PICKUP", "DROP"], required: true, index: true },
//     otpPurpose: { type: String, enum: ["START", "END"], default: "START", index: true },
//     otpHash: { type: String, required: true, select: false },
//     expiresAt: { type: Date, required: true, index: true },
//     attempts: { type: Number, default: 0 },
//     maxAttempts: { type: Number, required: true },
//     status: { type: String, enum: ["ACTIVE", "VERIFIED", "EXPIRED", "CANCELLED", "LOCKED"], default: "ACTIVE", index: true },
//     verifiedAt: Date,
//   },
//   { timestamps: true, versionKey: false },
// );

// transportOtpSchema.index({ assignmentId: 1, tripType: 1, status: 1 });
// transportOtpSchema.index({ assignmentId: 1, tripType: 1, otpPurpose: 1, status: 1 });

// export const TransportOtp = mongoose.model<TransportOtpAttrs>("TransportOtp", transportOtpSchema);
