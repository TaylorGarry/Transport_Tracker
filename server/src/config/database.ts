import mongoose from "mongoose";
import { env } from "./env";
import { RosterAssignment } from "../models/RosterAssignment";
import { TransportOtp } from "../models/TransportOtp";

const ensureSingleActiveOtpPerStage = async (): Promise<void> => {
  const duplicateStages = await TransportOtp.aggregate([
    { $match: { status: "ACTIVE" } },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $group: {
        _id: { assignmentId: "$assignmentId", tripType: "$tripType", otpPurpose: "$otpPurpose" },
        keepId: { $first: "$_id" },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);

  for (const stage of duplicateStages) {
    await TransportOtp.updateMany(
      {
        assignmentId: stage._id.assignmentId,
        tripType: stage._id.tripType,
        otpPurpose: stage._id.otpPurpose,
        status: "ACTIVE",
        _id: { $ne: stage.keepId },
      },
      { $set: { status: "CANCELLED" } },
    );
  }

  await TransportOtp.collection.createIndex(
    { assignmentId: 1, tripType: 1, otpPurpose: 1 },
    {
      name: "one_active_transport_otp_per_stage",
      unique: true,
      partialFilterExpression: { status: "ACTIVE" },
    },
  );
};

export const connectDatabase = async (): Promise<void> => {
  await mongoose.connect(env.mongoUri);
  await RosterAssignment.syncIndexes();
  await ensureSingleActiveOtpPerStage();
  console.log("MongoDB connected");
};
