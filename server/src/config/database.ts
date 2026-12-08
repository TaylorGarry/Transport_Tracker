import mongoose from "mongoose";
import { env } from "./env";
import { RosterAssignment } from "../models/RosterAssignment";
import { TransportQrToken } from "../models/TransportQrToken";
import { TripLocationPoint } from "../models/TripLocationPoint";
import { connectTaskManagerDB } from "./taskManagerDB";

export const connectDatabase = async (): Promise<void> => {
  // Connect to the primary Transport Tracker database
  await mongoose.connect(env.mongoUri);

  console.log("Transport Tracker MongoDB connected");

  // Connect to the TaskManager database
  await connectTaskManagerDB();

  console.log("TaskManager MongoDB connected");

  // Preserve existing index synchronization
  await RosterAssignment.syncIndexes();
  await TransportQrToken.syncIndexes();
  await TripLocationPoint.syncIndexes();

  console.log("All database connections initialized");
};
