import mongoose from "mongoose";
import { env } from "./env";
import { RosterAssignment } from "../models/RosterAssignment";
import { TransportQrToken } from "../models/TransportQrToken";
import { TripLocationPoint } from "../models/TripLocationPoint";
import { TripTrackingSummary } from "../models/TripTrackingSummary";
import { RegisteredDevice } from "../models/RegisteredDevice";
import { DeviceRegistrationHistory } from "../models/DeviceRegistrationHistory";
import { DeviceAuthChallenge } from "../models/DeviceAuthChallenge";
import { DeviceRequestNonce } from "../models/DeviceRequestNonce";
import { connectTaskManagerDB } from "./taskManagerDB";

export const connectDatabase = async (): Promise<void> => {
  // Connect to the primary Transport Tracker database
  await mongoose.connect(env.mongoUri);
  // Connect to the TaskManager database
  await connectTaskManagerDB();

  // Preserve existing index synchronization
  await RosterAssignment.syncIndexes();
  await TransportQrToken.syncIndexes();
  await TripLocationPoint.syncIndexes();
  await TripTrackingSummary.syncIndexes();
  await RegisteredDevice.syncIndexes();
  await DeviceRegistrationHistory.syncIndexes();
  await DeviceAuthChallenge.syncIndexes();
  await DeviceRequestNonce.syncIndexes();
};
