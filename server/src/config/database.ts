
import mongoose from "mongoose";
import { env } from "./env";
import { RosterAssignment } from "../models/RosterAssignment";
import { TransportOtp } from "../models/TransportOtp";
import { connectTaskManagerDB } from "./taskManagerDB";

const ensureSingleActiveOtpPerStage = async (): Promise<void> => {
  const duplicateStages = await TransportOtp.aggregate([
    { $match: { status: "ACTIVE" } },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $group: {
        _id: {
          assignmentId: "$assignmentId",
          tripType: "$tripType",
          otpPurpose: "$otpPurpose",
        },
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
  // Connect to the primary Transport Tracker database
  await mongoose.connect(env.mongoUri);

  console.log("Transport Tracker MongoDB connected");

  // Connect to the TaskManager database
  await connectTaskManagerDB();

  console.log("TaskManager MongoDB connected");

  // Preserve existing index synchronization
  await RosterAssignment.syncIndexes();

  // Preserve existing OTP index validation
  await ensureSingleActiveOtpPerStage();

  console.log("All database connections initialized");
};
