import { RosterAssignment } from "../models/RosterAssignment";
import { closeExpiredStages } from "./transportQrService";

const CHECK_INTERVAL_MS = 30_000;
const BATCH_SIZE = 250;

let checkInProgress = false;

const processExpiredQrStages = async () => {
  if (checkInProgress) return;
  checkInProgress = true;
  try {
    const cutoff = new Date(Date.now() - 20 * 60_000);
    const assignments = await RosterAssignment.find({
      status: "ASSIGNED",
      rosterStatusImported: true,
      calledInformed: false,
      $and: [
        { $or: [{ rosterStatus: "P" }, { transportStatus: "CAB_ARRANGED" }] },
        {
          $or: [
            { pickupDateTime: { $lte: cutoff }, "startPickupLocation.timestamp": { $exists: false }, "startPickupLocation.locationText": { $ne: "NA" } },
            { dropDateTime: { $lte: cutoff }, "endPickupLocation.timestamp": { $exists: false }, "endPickupLocation.locationText": { $ne: "NA" } },
            { startDropDateTime: { $lte: cutoff }, "startDropLocation.timestamp": { $exists: false }, "startDropLocation.locationText": { $ne: "NA" } },
            { endDropDateTime: { $lte: cutoff }, "endDropLocation.timestamp": { $exists: false }, "endDropLocation.locationText": { $ne: "NA" } },
          ],
        },
      ],
    }).limit(BATCH_SIZE);

    for (const assignment of assignments) {
      try {
        await closeExpiredStages(assignment);
      } catch (error) {
        console.error("[TRANSPORT_QR_EXPIRY] Failed to close expired stages for assignment", assignment._id.toString(), error);
      }
    }
  } catch (error) {
    console.error("[TRANSPORT_QR_EXPIRY] Expiry sweep failed", error);
  } finally {
    checkInProgress = false;
  }
};

export const startTransportQrExpiryService = (): NodeJS.Timeout => {
  void processExpiredQrStages();
  const timer = setInterval(() => void processExpiredQrStages(), CHECK_INTERVAL_MS);
  timer.unref();
  return timer;
};
