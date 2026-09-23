import mongoose from "mongoose";
import { env } from "./env";
import { RosterAssignment } from "../models/RosterAssignment";

export const connectDatabase = async (): Promise<void> => {
  await mongoose.connect(env.mongoUri);
  await RosterAssignment.syncIndexes();
  console.log("MongoDB connected");
};
