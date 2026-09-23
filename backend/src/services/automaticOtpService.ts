import { RosterAssignment } from "../models/RosterAssignment";
import { TransportOtp } from "../models/TransportOtp";
import { ROLES } from "../constants/access";
import type { AuthUser } from "../models/User";
import { generateOtp } from "./transportOperationService";

const OTP_LEAD_TIME_MS = 15 * 60 * 1000;
const CHECK_INTERVAL_MS = 60 * 1000;
const CATCH_UP_WINDOW_MS = 30 * 60 * 1000;

let checkInProgress = false;

const createDriverActor = (assignment: any): AuthUser => ({
  id: assignment.driverId.toString(),
  name: "Automatic OTP Scheduler",
  email: "system@transport.local",
  role: ROLES.DRIVER,
  permissions: [],
  isActive: true,
});

const processDueOtps = async (): Promise<void> => {
  if (checkInProgress) return;
  checkInProgress = true;

  try {
    const now = new Date();
    // A short catch-up window handles a server restart without sending old-day OTPs.
    const dueFrom = new Date(now.getTime() - CATCH_UP_WINDOW_MS);

    const assignments = await RosterAssignment.find({
      status: "ASSIGNED",
      calledInformed: false,
      $and: [
        { $or: [{ rosterStatus: "P" }, { transportStatus: "CAB_ARRANGED" }] },
        {
          $or: [
            { pickupDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) }, pickupOtpStatus: "NOT_GENERATED" },
            { dropDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) }, dropOtpStatus: "NOT_GENERATED" },
            { dropDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) } },
          ],
        },
      ],
    }).populate("employeeId");

    for (const assignment of assignments) {
      const actor = createDriverActor(assignment);
      const duePickup = assignment.pickupOtpStatus === "NOT_GENERATED"
        && assignment.pickupDateTime.getTime() - OTP_LEAD_TIME_MS <= now.getTime()
        && assignment.pickupDateTime.getTime() - OTP_LEAD_TIME_MS >= dueFrom.getTime();
      const dueDrop = assignment.dropOtpStatus === "NOT_GENERATED"
        && assignment.dropDateTime.getTime() - OTP_LEAD_TIME_MS <= now.getTime()
        && assignment.dropDateTime.getTime() - OTP_LEAD_TIME_MS >= dueFrom.getTime();
      const dueEndTrip = assignment.dropDateTime.getTime() - OTP_LEAD_TIME_MS <= now.getTime()
        && assignment.dropDateTime.getTime() - OTP_LEAD_TIME_MS >= dueFrom.getTime()
        && assignment.dropDateTime.getTime() > now.getTime();

      try {
        if (duePickup && assignment.pickupDateTime.getTime() > now.getTime()) {
          await generateOtp({ assignmentId: assignment._id.toString(), tripType: "PICKUP", otpPurpose: "START" }, actor);
        }
        if (dueDrop && assignment.dropDateTime.getTime() > now.getTime()) {
          await generateOtp({ assignmentId: assignment._id.toString(), tripType: "DROP", otpPurpose: "START" }, actor);
        }
        if (dueEndTrip && assignment.pickupOtpStatus === "VERIFIED") {
          const existingEndPickupOtp = await TransportOtp.findOne({ assignmentId: assignment._id, tripType: "PICKUP", otpPurpose: "END", status: { $in: ["ACTIVE", "VERIFIED"] } });
          if (!existingEndPickupOtp) {
            await generateOtp({ assignmentId: assignment._id.toString(), tripType: "PICKUP", otpPurpose: "END" }, actor);
          }
        }
        if (dueEndTrip && assignment.dropOtpStatus === "VERIFIED") {
          const existingEndDropOtp = await TransportOtp.findOne({ assignmentId: assignment._id, tripType: "DROP", otpPurpose: "END", status: { $in: ["ACTIVE", "VERIFIED"] } });
          if (!existingEndDropOtp) {
            await generateOtp({ assignmentId: assignment._id.toString(), tripType: "DROP", otpPurpose: "END" }, actor);
          }
        }
      } catch (error) {
        console.error("[AUTOMATIC_OTP] Failed for assignment:", assignment._id.toString(), error);
      }
    }
  } catch (error) {
    console.error("[AUTOMATIC_OTP] Failed to process due OTPs:", error);
  } finally {
    checkInProgress = false;
  }
};

export const startAutomaticOtpService = (): NodeJS.Timeout => {
  void processDueOtps();
  return setInterval(() => void processDueOtps(), CHECK_INTERVAL_MS);
};
