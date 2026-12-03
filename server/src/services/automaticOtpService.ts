// import { RosterAssignment } from "../models/RosterAssignment";
// import { TransportOtp } from "../models/TransportOtp";
// import { ROLES } from "../constants/access";
// import type { AuthUser } from "../models/User";
// import { generateOtp } from "./transportOperationService";
//
// const OTP_LEAD_TIME_MS = 15 * 60 * 1000;
// const CHECK_INTERVAL_MS = 60 * 1000;
// const SCHEDULER_GRACE_MS = 2 * 60 * 1000;
//
// let checkInProgress = false;
//
// const createDriverActor = (assignment: any): AuthUser => ({
//   id: assignment.driverId.toString(),
//   name: "Automatic OTP Scheduler",
//   email: "system@transport.local",
//   role: ROLES.DRIVER,
//   permissions: [],
//   isActive: true,
// });
//
// const processDueOtps = async (): Promise<void> => {
//   if (checkInProgress) return;
//   checkInProgress = true;
//
//   try {
//     const now = new Date();
//     // Allow small polling/restart delays without backfilling several OTP stages together.
//     const dueFrom = new Date(now.getTime() - SCHEDULER_GRACE_MS);
//
//     const assignments = await RosterAssignment.find({
//       status: "ASSIGNED",
//       calledInformed: false,
//       $and: [
//         { $or: [{ rosterStatus: "P" }, { transportStatus: "CAB_ARRANGED" }] },
//         {
//           $or: [
//             { pickupDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) }, pickupOtpStatus: "NOT_GENERATED" },
//             { dropDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) } },
//             { startDropDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) } },
//             { endDropDateTime: { $gte: new Date(dueFrom.getTime() + OTP_LEAD_TIME_MS), $lte: new Date(now.getTime() + OTP_LEAD_TIME_MS) } },
//           ],
//         },
//       ],
//     });
//
//     for (const assignment of assignments) {
//       const actor = createDriverActor(assignment);
//       const isDue = (eventTime: Date | undefined): eventTime is Date => {
//         if (!eventTime) return false;
//         const sendAt = eventTime.getTime() - OTP_LEAD_TIME_MS;
//         return sendAt <= now.getTime() && sendAt >= dueFrom.getTime() && eventTime.getTime() > now.getTime();
//       };
//       const startDropDateTime = assignment.startDropDateTime;
//       const endDropDateTime = assignment.endDropDateTime;
//       const dueStages = [
//         assignment.pickupOtpStatus === "NOT_GENERATED" && isDue(assignment.pickupDateTime)
//           ? { scheduledAt: assignment.pickupDateTime.getTime() - OTP_LEAD_TIME_MS, tripType: "PICKUP" as const, otpPurpose: "START" as const }
//           : undefined,
//         assignment.pickupOtpStatus === "VERIFIED" && isDue(assignment.dropDateTime)
//           ? { scheduledAt: assignment.dropDateTime.getTime() - OTP_LEAD_TIME_MS, tripType: "PICKUP" as const, otpPurpose: "END" as const }
//           : undefined,
//         assignment.dropOtpStatus === "NOT_GENERATED"
//           && startDropDateTime !== undefined
//           && startDropDateTime.getTime() > assignment.dropDateTime.getTime()
//           && isDue(startDropDateTime)
//           ? { scheduledAt: startDropDateTime.getTime() - OTP_LEAD_TIME_MS, tripType: "DROP" as const, otpPurpose: "START" as const }
//           : undefined,
//         isDue(endDropDateTime)
//           ? { scheduledAt: endDropDateTime.getTime() - OTP_LEAD_TIME_MS, tripType: "DROP" as const, otpPurpose: "END" as const }
//           : undefined,
//       ].filter((stage): stage is NonNullable<typeof stage> => stage !== undefined)
//         .sort((a, b) => a.scheduledAt - b.scheduledAt);
//
//       try {
//         // Separate stage emails when multiple schedule windows overlap after polling or restart delays.
//         for (const stage of dueStages) {
//           if (stage.otpPurpose === "END") {
//             const existingOtp = await TransportOtp.findOne({
//               assignmentId: assignment._id,
//               tripType: stage.tripType,
//               otpPurpose: stage.otpPurpose,
//               status: { $in: ["ACTIVE", "VERIFIED"] },
//             });
//             if (existingOtp) continue;
//           }
//
//           console.log("[OTP_TRACE] Scheduler stage due", {
//             at: new Date().toISOString(),
//             pid: process.pid,
//             assignmentId: assignment._id.toString(),
//             tripType: stage.tripType,
//             otpPurpose: stage.otpPurpose,
//             scheduledEventAt: new Date(stage.scheduledAt + OTP_LEAD_TIME_MS).toISOString(),
//             scheduledSendAt: new Date(stage.scheduledAt).toISOString(),
//           });
//           const result = await generateOtp({
//             assignmentId: assignment._id.toString(),
//             tripType: stage.tripType,
//             otpPurpose: stage.otpPurpose,
//           }, actor);
//           if (result.emailSent) break;
//         }
//       } catch (error) {
//         console.error("[AUTOMATIC_OTP] Failed for assignment:", assignment._id.toString(), error);
//       }
//     }
//   } catch (error) {
//     console.error("[AUTOMATIC_OTP] Failed to process due OTPs:", error);
//   } finally {
//     checkInProgress = false;
//   }
// };
//
// export const startAutomaticOtpService = (): NodeJS.Timeout => {
//   void processDueOtps();
//   return setInterval(() => void processDueOtps(), CHECK_INTERVAL_MS);
// };
