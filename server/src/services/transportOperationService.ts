// import crypto from "node:crypto";
// import mongoose, { type HydratedDocument } from "mongoose";
// import { env } from "../config/env";
// import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
// import { Employee } from "../models/Employee";
// import { RosterAssignment, type LocationCapture } from "../models/RosterAssignment";
// import { TransportOtp, type TransportOtpAttrs } from "../models/TransportOtp";
// import { TransportRequest } from "../models/TransportRequest";
// import { TripRecord, type TripType } from "../models/TripRecord";
// import { WeeklyRoster } from "../models/WeeklyRoster";
// import { ApiError } from "../utils/apiError";
// import { logAudit } from "./auditService";
// import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
// import { sendEmail } from "./emailService";
// import { getBusinessRules, isOfficeIp } from "./settingsService";
// import { deriveCompletedTransportStatus, requiresTransport } from "./transportRules";
// import type { AuthUser } from "../models/User";
// import type {
//   CreateTransportRequestInput,
//   EmployeeInformedInput,
//   GenerateOtpInput,
//   ReviewTransportRequestInput,
//   StartTripInput,
//   VerifyOtpInput,
// } from "../validators/transportSchemas";

// console.log("[TRANSPORT_SERVICE] Module loaded at", new Date().toISOString());

// const toDateOnly = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
// const toDateRange = (value: Date) => {
//   const start = toDateOnly(value);
//   const end = new Date(start);
//   end.setDate(end.getDate() + 1);
//   return { start, end };
// };
// const getIdString = (value: unknown): string => {
//   if (typeof value === "object" && value !== null && "_id" in value) return String((value as { _id: unknown })._id);
//   return String(value);
// };

// // A Cab Reassignment approval makes a WO/leave assignment transport-active
// // without changing its original roster status.
// const requiresAssignedTransport = (assignment: {
//   rosterStatus: Parameters<typeof requiresTransport>[0];
//   transportStatus: string;
//   exceptionReason?: string;
//   pickupOtpStatus: string;
//   dropOtpStatus: string;
// }): boolean => {
//   if (requiresTransport(assignment.rosterStatus) || assignment.transportStatus === "CAB_ARRANGED") return true;

//   // Allows reassignment records that were progressed before the
//   // CAB_ARRANGED status-preservation fix, including their final end OTP.
//   return Boolean(assignment.exceptionReason?.toLowerCase().includes("cab reassignment approved"));
// };
// const hashOtp = (otp: string) => crypto.createHmac("sha256", env.jwtSecret).update(otp).digest("hex");
// const OTP_VALIDITY_MS = 2 * 60 * 60 * 1000;
// const otpGenerationInFlight = new Map<string, Promise<any>>();
// const generateNumericOtp = (length: number) => {
//   const min = 10 ** (length - 1);
//   const max = 10 ** length - 1;
//   return String(crypto.randomInt(min, max));
// };

// console.log("[TRANSPORT_SERVICE] Helper functions defined");

// const assertPublished = async (rosterId: string) => {
//   console.log("[TRANSPORT_SERVICE] assertPublished() called for rosterId:", rosterId);
//   const roster = await WeeklyRoster.findById(rosterId);
//   if (!roster || roster.status !== "PUBLISHED") {
//     console.error("[TRANSPORT_SERVICE] Roster not published:", { rosterId, found: !!roster, status: roster?.status });
//     throw new ApiError(400, "Only published roster assignments can be operated.", "ROSTER_NOT_PUBLISHED");
//   }
//   console.log("[TRANSPORT_SERVICE] Roster is published:", rosterId);
// };

// const assertRosterStatusImported = (assignment: { rosterStatusImported?: boolean }) => {
//   if (!assignment.rosterStatusImported) {
//     throw new ApiError(400, "Roster status has not been uploaded for this employee.", "ROSTER_STATUS_NOT_IMPORTED");
//   }
// };

// const ensureDriverAssignment = async (assignmentId: string, driverId: string) => {
//   console.log("[TRANSPORT_SERVICE] ensureDriverAssignment() called:", { assignmentId, driverId });
//   const assignment = await RosterAssignment.findOne({ _id: assignmentId, driverId, status: "ASSIGNED" })
//     .populate("employeeId")
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId");
//   if (!assignment) {
//     console.error("[TRANSPORT_SERVICE] Assignment not found:", { assignmentId, driverId });
//     throw new ApiError(404, "Roster assignment not found for this driver.", "ROSTER_ASSIGNMENT_NOT_FOUND");
//   }
//   console.log("[TRANSPORT_SERVICE] Assignment found:", {
//     assignmentId: assignment._id.toString(),
//     rosterId: getIdString(assignment.rosterId),
//     employeeId: getIdString(assignment.employeeId),
//   });
//   await assertPublished(getIdString(assignment.rosterId));
//   return assignment;
// };

// const findDriverGroupAssignments = async (input: StartTripInput, driverId: string) => {
//   console.log("[TRANSPORT_SERVICE] findDriverGroupAssignments() called:", { driverId, input });
//   const { start, end } = toDateRange(input.rosterDate);
//   console.log("[TRANSPORT_SERVICE] Date range:", { start, end });

//   const assignments = await RosterAssignment.find({
//     driverId,
//     status: "ASSIGNED",
//     rosterDate: { $gte: start, $lt: end },
//   })
//     .populate("rosterId")
//     .sort({ pickupDateTime: 1 });

//   console.log("[TRANSPORT_SERVICE] Found assignments count:", assignments.length);

//   const publishedAssignments = assignments.filter((assignment) => {
//     const roster = assignment.rosterId as any;
//     return roster?.status === "PUBLISHED";
//   });

//   console.log("[TRANSPORT_SERVICE] Published assignments count:", publishedAssignments.length);

//   const targetKey = [toDateOnly(input.rosterDate).toISOString().slice(0, 10), input.shiftId, input.cabId, input.routeId].join("|");
//   const grouped = new Map<string, typeof publishedAssignments>();
//   publishedAssignments.forEach((assignment) => {
//     const key = [
//       toDateOnly(assignment.rosterDate).toISOString().slice(0, 10),
//       getIdString(assignment.shiftId),
//       getIdString(assignment.cabId),
//       getIdString(assignment.routeId),
//     ].join("|");
//     const list = grouped.get(key) ?? [];
//     list.push(assignment);
//     grouped.set(key, list);
//   });

//   console.log("[TRANSPORT_SERVICE] Grouped assignments:", {
//     targetKey,
//     groupCount: grouped.size,
//     keys: Array.from(grouped.keys()),
//   });

//   const resolvedAssignments = grouped.get(targetKey) ?? (grouped.size === 1 ? Array.from(grouped.values())[0] : []);

//   if (resolvedAssignments.length === 0) {
//     console.error("[TRANSPORT_SERVICE] No assignments found for trip");
//     throw new ApiError(404, "No roster assignments found for this trip.", "TRIP_ASSIGNMENTS_NOT_FOUND");
//   }

//   if (resolvedAssignments.some((assignment) => !assignment.rosterStatusImported)) {
//     throw new ApiError(400, "Roster status has not been uploaded for all employees in this trip.", "ROSTER_STATUS_NOT_IMPORTED");
//   }

//   console.log("[TRANSPORT_SERVICE] Resolved assignments count:", resolvedAssignments.length);
//   await assertPublished(getIdString(resolvedAssignments[0].rosterId));
//   return resolvedAssignments;
// };

// const createEmployeeEvent = async (assignment: any, input: {
//   eventType: "OTP_GENERATED" | "OTP_VERIFIED" | "OTP_FAILED" | "EMPLOYEE_INFORMED" | "NCNS_CREATED" | "STATUS_CHANGED";
//   tripType?: TripType;
//   tripId?: string;
//   details?: unknown;
//   location?: LocationCapture;
//   ip?: string;
//   createdBy?: string;
// }) => {
//   console.log("[TRANSPORT_SERVICE] createEmployeeEvent() called:", {
//     assignmentId: assignment._id.toString(),
//     eventType: input.eventType,
//     tripType: input.tripType,
//   });
//   return EmployeeTransportEvent.create({
//     assignmentId: assignment._id,
//     rosterId: assignment.rosterId,
//     rosterDate: assignment.rosterDate,
//     employeeId: assignment.employeeId,
//     driverId: assignment.driverId,
//     cabId: assignment.cabId,
//     routeId: assignment.routeId,
//     shiftId: assignment.shiftId,
//     eventType: input.eventType,
//     tripType: input.tripType,
//     tripId: input.tripId,
//     details: input.details,
//     location: input.location,
//     ip: input.ip,
//     createdBy: input.createdBy,
//   });
// };

// const reverseGeocode = async (latitude: number, longitude: number): Promise<string | undefined> => {
//   try {
//     const query = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude) });
//     const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
//       headers: { "User-Agent": "TransportTracker/1.0" },
//       signal: AbortSignal.timeout(2500),
//     });
//     if (!response.ok) return undefined;
//     const result = (await response.json()) as { display_name?: string };
//     return result.display_name?.trim() || undefined;
//   } catch {
//     return undefined;
//   }
// };

// export const startTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] startTrip() called:", {
//     actorId: actor.id,
//     tripType: input.tripType,
//     ip,
//     rosterDate: input.rosterDate,
//   });

//   const assignments = await findDriverGroupAssignments(input, actor.id);
//   console.log("[TRANSPORT_SERVICE] Found assignments for trip:", assignments.length);

//   if (input.tripType === "DROP" && !(await isOfficeIp(ip))) {
//     console.error("[TRANSPORT_SERVICE] Office IP required for drop trip");
//     throw new ApiError(403, "Please reach the office to start the drop trip.", "OFFICE_IP_REQUIRED");
//   }

//   const first = assignments[0];
//   const tripFilter = {
//     rosterDate: first.rosterDate,
//     shiftId: first.shiftId,
//     driverId: first.driverId,
//     cabId: first.cabId,
//     routeId: first.routeId,
//     tripType: input.tripType,
//   };

//   console.log("[TRANSPORT_SERVICE] Trip filter:", tripFilter);

//   const existingTrip = await TripRecord.findOne(tripFilter);
//   if (existingTrip && ["IN_PROGRESS", "COMPLETED"].includes(existingTrip.status)) {
//     console.error("[TRANSPORT_SERVICE] Trip already started:", existingTrip.status);
//     throw new ApiError(
//       409,
//       `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} trip has already been started.`,
//       "TRIP_ALREADY_STARTED",
//     );
//   }

//   console.log("[TRANSPORT_SERVICE] Creating/updating trip...");
//   const trip = await TripRecord.findOneAndUpdate(
//     tripFilter,
//     {
//       rosterId: first.rosterId,
//       rosterDate: first.rosterDate,
//       shiftId: first.shiftId,
//       driverId: first.driverId,
//       cabId: first.cabId,
//       routeId: first.routeId,
//       tripType: input.tripType,
//       status: "IN_PROGRESS",
//       startTimestamp: new Date(),
//       startIp: ip,
//     },
//     { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
//   );

//   console.log("[TRANSPORT_SERVICE] Trip started:", trip._id.toString());

//   const update = input.tripType === "PICKUP" ? { pickupStatus: "IN_PROGRESS" } : { dropStatus: "IN_PROGRESS" };
//   const transportAssignments = assignments.filter(requiresAssignedTransport);
//   console.log("[TRANSPORT_SERVICE] Updating assignments count:", transportAssignments.length);

//   await RosterAssignment.updateMany(
//     { _id: { $in: transportAssignments.map((assignment) => assignment._id) } },
//     update,
//   );

//   await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
//   await logAudit({ actor, action: `${input.tripType}_TRIP_STARTED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  
//   console.log("[TRANSPORT_SERVICE] startTrip() completed successfully");
//   return trip;
// };

// export const endTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] endTrip() called:", {
//     actorId: actor.id,
//     tripType: input.tripType,
//     ip,
//     rosterDate: input.rosterDate,
//   });

//   const assignments = await findDriverGroupAssignments(input, actor.id);
//   console.log("[TRANSPORT_SERVICE] Found assignments for trip end:", assignments.length);

//   if (input.tripType === "PICKUP" && !(await isOfficeIp(ip))) {
//     console.error("[TRANSPORT_SERVICE] Office IP required for pickup trip end");
//     throw new ApiError(403, "Please reach the office to end this trip.", "OFFICE_IP_REQUIRED");
//   }

//   const transportAssignments = assignments.filter(
//     (assignment) =>
//       requiresAssignedTransport(assignment) &&
//       (input.tripType === "PICKUP" ? assignment.pickupStatus !== "NOT_REQUIRED" : assignment.dropStatus !== "NOT_REQUIRED"),
//   );
//   const verifiedEndOtps = await TransportOtp.find({
//     assignmentId: { $in: transportAssignments.map((assignment) => assignment._id) },
//     tripType: input.tripType,
//     otpPurpose: "END",
//     status: "VERIFIED",
//   }).select("assignmentId");
//   const verifiedEndOtpIds = new Set(verifiedEndOtps.map((otp) => otp.assignmentId.toString()));
//   if (transportAssignments.some((assignment) => !verifiedEndOtpIds.has(assignment._id.toString()))) {
//     throw new ApiError(400, `Verify the end ${input.tripType.toLowerCase()} OTP before ending this trip.`, "END_OTP_REQUIRED");
//   }

//   const trip = await TripRecord.findOne({
//     rosterDate: toDateOnly(input.rosterDate),
//     shiftId: input.shiftId,
//     driverId: actor.id,
//     cabId: input.cabId,
//     routeId: input.routeId,
//     tripType: input.tripType,
//   });

//   if (!trip || trip.status !== "IN_PROGRESS") {
//     console.error("[TRANSPORT_SERVICE] Trip not in progress:", { found: !!trip, status: trip?.status });
//     throw new ApiError(400, "Trip is not in progress.", "TRIP_NOT_IN_PROGRESS");
//   }

//   console.log("[TRANSPORT_SERVICE] Ending trip:", trip._id.toString());
//   trip.status = "COMPLETED";
//   trip.endTimestamp = new Date();
//   trip.endIp = ip;
//   await trip.save();

//   console.log("[TRANSPORT_SERVICE] Processing assignments...");
//   for (const assignment of assignments) {
//     if (!requiresAssignedTransport(assignment)) continue;
//     console.log("[TRANSPORT_SERVICE] Processing assignment:", assignment._id.toString());

//     if (input.tripType === "PICKUP") {
//       if (assignment.pickupOtpStatus !== "VERIFIED" && !assignment.calledInformed) {
//         console.log("[TRANSPORT_SERVICE] Creating NCNS for assignment:", assignment._id.toString());
//         assignment.transportStatus = "NCNS";
//         assignment.ncnsTimestamp = new Date();
//         assignment.pickupStatus = "SKIPPED";
//         assignment.dropStatus = "NOT_REQUIRED";
//         assignment.dropOtpStatus = "NOT_REQUIRED";
//         await createEmployeeEvent(assignment, {
//           eventType: "NCNS_CREATED",
//           tripType: "PICKUP",
//           tripId: trip._id.toString(),
//           ip,
//           createdBy: actor.id,
//           details: { reason: "No pickup OTP and no informed exception." },
//         });
//       } else if (assignment.pickupOtpStatus === "VERIFIED") {
//         console.log("[TRANSPORT_SERVICE] Pickup completed for assignment:", assignment._id.toString());
//         assignment.pickupStatus = "COMPLETED";
//       }
//     } else if (assignment.dropOtpStatus === "VERIFIED") {
//       console.log("[TRANSPORT_SERVICE] Drop completed for assignment:", assignment._id.toString());
//       assignment.dropStatus = "COMPLETED";
//     }
//     await assignment.save();
//     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//   }

//   await logAudit({ actor, action: `${input.tripType}_TRIP_ENDED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
//   console.log("[TRANSPORT_SERVICE] endTrip() completed successfully");
//   return trip;
// };

// // export const generateOtp = async (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
// //   console.log("[TRANSPORT_SERVICE] ========== generateOtp() START ==========");
// //   console.log("[TRANSPORT_SERVICE] Input:", {
// //     assignmentId: input.assignmentId,
// //     tripType: input.tripType,
// //     actorId: actor.id,
// //     ip,
// //   });

// //   try {
// //     console.log("[TRANSPORT_SERVICE] Step 1: Ensuring driver assignment...");
// //     const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
// //     console.log("[TRANSPORT_SERVICE] ✓ Assignment found:", {
// //       assignmentId: assignment._id.toString(),
// //       rosterStatus: assignment.rosterStatus,
// //       transportStatus: assignment.transportStatus,
// //       employeeId: getIdString(assignment.employeeId),
// //     });

// //     console.log("[TRANSPORT_SERVICE] Step 2: Checking if transport is required...");
// //     if (!requiresTransport(assignment.rosterStatus)) {
// //       console.error("[TRANSPORT_SERVICE] ✗ Transport not required for this roster status");
// //       throw new ApiError(400, "OTP is not required for this roster status.", "OTP_NOT_REQUIRED");
// //     }
// //     console.log("[TRANSPORT_SERVICE] ✓ Transport is required");

// //     console.log("[TRANSPORT_SERVICE] Step 3: Checking exceptions...");
// //     if (assignment.transportStatus === "NCNS" || assignment.calledInformed) {
// //       console.error("[TRANSPORT_SERVICE] ✗ Exception exists:", {
// //         transportStatus: assignment.transportStatus,
// //         calledInformed: assignment.calledInformed,
// //       });
// //       throw new ApiError(400, "OTP cannot be generated after an exception or NCNS.", "OTP_NOT_ALLOWED");
// //     }
// //     console.log("[TRANSPORT_SERVICE] ✓ No exceptions found");

// //     console.log("[TRANSPORT_SERVICE] Step 4: Getting business rules...");
// //     const rules = await getBusinessRules();
// //     console.log("[TRANSPORT_SERVICE] Business rules:", {
// //       otpLength: rules.otpLength,
// //       otpExpiresInMinutes: rules.otpExpiresInMinutes,
// //       otpMaxAttempts: rules.otpMaxAttempts,
// //     });

// //     console.log("[TRANSPORT_SERVICE] Step 5: Generating OTP...");
// //     const otp = generateNumericOtp(rules.otpLength);
// //     console.log("[TRANSPORT_SERVICE] ✓ OTP generated:", {
// //       otp,
// //       length: otp.length,
// //       type: typeof otp,
// //     });

// //     console.log("[TRANSPORT_SERVICE] Step 6: Cancelling old OTPs...");
// //     await TransportOtp.updateMany(
// //       { assignmentId: assignment._id, tripType: input.tripType, status: "ACTIVE" },
// //       { status: "CANCELLED" }
// //     );
// //     console.log("[TRANSPORT_SERVICE] ✓ Old OTPs cancelled");

// //     console.log("[TRANSPORT_SERVICE] Step 7: Creating new OTP record...");
// //     const record = await TransportOtp.create({
// //       assignmentId: assignment._id,
// //       rosterId: assignment.rosterId,
// //       employeeId: getIdString(assignment.employeeId),
// //       driverId: actor.id,
// //       tripType: input.tripType,
// //       otpHash: hashOtp(otp),
// //       expiresAt: new Date(Date.now() + rules.otpExpiresInMinutes * 60 * 1000),
// //       attempts: 0,
// //       maxAttempts: rules.otpMaxAttempts,
// //       status: "ACTIVE",
// //     });
// //     console.log("[TRANSPORT_SERVICE] ✓ OTP record created:", {
// //       otpId: record._id.toString(),
// //       expiresAt: record.expiresAt,
// //     });

// //     console.log("[TRANSPORT_SERVICE] Step 8: Updating assignment status...");
// //     if (input.tripType === "PICKUP") {
// //       assignment.pickupOtpStatus = "GENERATED";
// //       console.log("[TRANSPORT_SERVICE] ✓ Pickup OTP status set to GENERATED");
// //     } else {
// //       assignment.dropOtpStatus = "GENERATED";
// //       console.log("[TRANSPORT_SERVICE] ✓ Drop OTP status set to GENERATED");
// //     }
// //     await assignment.save();
// //     console.log("[TRANSPORT_SERVICE] ✓ Assignment saved");

// //     const employee = assignment.employeeId as any;
// //     const rawEmployeeEmail = String(employee.email);
// //     const employeeEmail = rawEmployeeEmail.replace(/\\@/g, "@").trim();
// //     console.log("[TRANSPORT_SERVICE] Step 9: Preparing email...");
// //     console.log("[TRANSPORT_SERVICE] Employee details:", {
// //       employeeId: getIdString(assignment.employeeId),
// //       email: rawEmployeeEmail,
// //       normalizedEmail: employeeEmail,
// //       emailHasBackslash: rawEmployeeEmail.includes("\\"),
// //       emailTrimmed: rawEmployeeEmail.trim(),
// //       name: employee.name,
// //       department: employee.department,
// //     });
// //     console.log("[TRANSPORT_SERVICE] Email recipient sanity check:", {
// //       containsAt: employeeEmail.includes("@"),
// //       containsBackslash: employeeEmail.includes("\\"),
// //       hasLeadingOrTrailingSpaces: rawEmployeeEmail !== rawEmployeeEmail.trim(),
// //       normalizedRecipient: employeeEmail,
// //     });

// //     let emailError: string | undefined;
// //     try {
// //       console.log("[TRANSPORT_SERVICE] 📧 ABOUT TO SEND EMAIL...");
// //       console.log("[TRANSPORT_SERVICE] Email details:", {
// //         to: employeeEmail,
// //         subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
// //         text: `Your ${input.tripType.toLowerCase()} transport OTP is ${otp}. It expires in ${rules.otpExpiresInMinutes} minutes.`,
// //       });

// //       const emailResult = await sendEmail({
// //         to: employeeEmail,
// //         subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
// //         text: `Your ${input.tripType.toLowerCase()} transport OTP is ${otp}. It expires in ${rules.otpExpiresInMinutes} minutes.`,
// //       });

// //       console.log("[TRANSPORT_SERVICE] ✅ Email sent successfully!");
// //       console.log("[TRANSPORT_SERVICE] Email result:", {
// //         messageId: emailResult.messageId,
// //         response: emailResult.response,
// //         accepted: emailResult.accepted,
// //         rejected: emailResult.rejected,
// //       });
// //     } catch (error) {
// //       emailError = error instanceof Error ? error.message : "Email delivery failed.";
// //       console.error("[TRANSPORT_SERVICE] ❌ Email failed!");
// //       console.error("[TRANSPORT_SERVICE] Email error details:", {
// //         error: emailError,
// //         stack: error instanceof Error ? error.stack : undefined,
// //         to: employeeEmail,
// //         subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
// //       });
// //     }

// //     console.log("[TRANSPORT_SERVICE] Step 10: Creating employee event...");
// //     await createEmployeeEvent(assignment, {
// //       eventType: "OTP_GENERATED",
// //       tripType: input.tripType,
// //       ip,
// //       createdBy: actor.id,
// //     });
// //     console.log("[TRANSPORT_SERVICE] ✓ Employee event created");

// //     console.log("[TRANSPORT_SERVICE] Step 11: Logging audit...");
// //     await logAudit({
// //       actor,
// //       action: "OTP_GENERATED",
// //       entity: "RosterAssignment",
// //       entityId: assignment._id.toString(),
// //       ip,
// //     });
// //     console.log("[TRANSPORT_SERVICE] ✓ Audit logged");

// //     console.log("[TRANSPORT_SERVICE] Step 12: Rebuilding daily transport record...");
// //     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
// //     console.log("[TRANSPORT_SERVICE] ✓ Daily transport record rebuilt");

// //     const result = {
// //       otpId: record._id.toString(),
// //       expiresAt: record.expiresAt,
// //       emailSent: !emailError,
// //       emailError,
// //     };

// //     console.log("[TRANSPORT_SERVICE] ========== generateOtp() SUCCESS ==========");
// //     console.log("[TRANSPORT_SERVICE] Result:", result);
    
// //     // Log OTP separately for easy debugging
// //     console.log("[TRANSPORT_SERVICE] 🔑 OTP for debugging:", {
// //       otp,
// //       employeeEmail,
// //       assignmentId: assignment._id.toString(),
// //     });

// //     return result;
// //   } catch (error) {
// //     console.error("[TRANSPORT_SERVICE] ========== generateOtp() ERROR ==========");
// //     console.error("[TRANSPORT_SERVICE] Error details:", {
// //       error: error instanceof Error ? error.message : String(error),
// //       stack: error instanceof Error ? error.stack : undefined,
// //       input,
// //     });
// //     throw error;
// //   }
// // };



// const generateOtpOnce = async (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] ========== generateOtp() START ==========");
//   console.log("[TRANSPORT_SERVICE] Input:", {
//     assignmentId: input.assignmentId,
//     tripType: input.tripType,
//     actorId: actor.id,
//     ip,
//   });

//   try {
//     console.log("[TRANSPORT_SERVICE] Step 1: Ensuring driver assignment...");
//     const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
//     assertRosterStatusImported(assignment);
//     const otpPurpose = input.otpPurpose ?? (
//       input.tripType === "PICKUP"
//         ? assignment.pickupOtpStatus === "VERIFIED" ? "END" : "START"
//         : assignment.dropOtpStatus === "VERIFIED" ? "END" : "START"
//     );
//     console.log("[OTP_TRACE] Stage resolved", {
//       at: new Date().toISOString(),
//       pid: process.pid,
//       cwd: process.cwd(),
//       sourceFile: __filename,
//       assignmentId: input.assignmentId,
//       tripType: input.tripType,
//       requestedPurpose: input.otpPurpose ?? "INFERRED",
//       resolvedPurpose: otpPurpose,
//       source: actor.name === "Automatic OTP Scheduler" ? "SCHEDULER" : "API",
//       validityHours: OTP_VALIDITY_MS / (60 * 60 * 1000),
//     });
//     console.log("[TRANSPORT_SERVICE] ✓ Assignment found:", {
//       assignmentId: assignment._id.toString(),
//       rosterStatus: assignment.rosterStatus,
//       transportStatus: assignment.transportStatus,
//       employeeId: getIdString(assignment.employeeId),
//     });

//     console.log("[TRANSPORT_SERVICE] Step 2: Checking if transport is required...");
//     if (!requiresAssignedTransport(assignment)) {
//       console.error("[TRANSPORT_SERVICE] ✗ Transport not required for this roster status");
//       throw new ApiError(400, "OTP is not required for this roster status.", "OTP_NOT_REQUIRED");
//     }
//     console.log("[TRANSPORT_SERVICE] ✓ Transport is required");

//     // Covers reassignments approved before this flow was introduced, whose
//     // original WO/leave state may still have NOT_REQUIRED leg statuses.
//     if (assignment.transportStatus === "CAB_ARRANGED") {
//       let assignmentUpdated = false;
//       if (assignment.pickupStatus === "NOT_REQUIRED") {
//         assignment.pickupStatus = "NOT_STARTED";
//         assignmentUpdated = true;
//       }
//       if (assignment.dropStatus === "NOT_REQUIRED") {
//         assignment.dropStatus = "NOT_STARTED";
//         assignmentUpdated = true;
//       }
//       if (assignment.pickupOtpStatus === "NOT_REQUIRED") {
//         assignment.pickupOtpStatus = "NOT_GENERATED";
//         assignmentUpdated = true;
//       }
//       if (assignment.dropOtpStatus === "NOT_REQUIRED") {
//         assignment.dropOtpStatus = "NOT_GENERATED";
//         assignmentUpdated = true;
//       }
//       if (assignmentUpdated) await assignment.save();
//     }

//     console.log("[TRANSPORT_SERVICE] Step 3: Checking exceptions...");
//     if (assignment.transportStatus === "NCNS" || assignment.calledInformed) {
//       console.error("[TRANSPORT_SERVICE] ✗ Exception exists:", {
//         transportStatus: assignment.transportStatus,
//         calledInformed: assignment.calledInformed,
//       });
//       throw new ApiError(400, "OTP cannot be generated after an exception or NCNS.", "OTP_NOT_ALLOWED");
//     }
//     console.log("[TRANSPORT_SERVICE] ✓ No exceptions found");

//     const activeOtpQuery = {
//       assignmentId: assignment._id,
//       tripType: input.tripType,
//       otpPurpose,
//       status: "ACTIVE" as const,
//     };
//     const existingActiveOtp = await TransportOtp.findOne(activeOtpQuery).sort({ createdAt: -1, _id: -1 });
//     if (existingActiveOtp) {
//       const activeOtp = existingActiveOtp as any;
//       const existingActiveOtpId = activeOtp._id as mongoose.Types.ObjectId;
//       const issuedAt = activeOtp.createdAt instanceof Date ? activeOtp.createdAt : new Date();
//       const enforcedExpiry = new Date(issuedAt.getTime() + OTP_VALIDITY_MS);
//       if (enforcedExpiry.getTime() <= Date.now()) {
//         activeOtp.status = "EXPIRED";
//         await activeOtp.save();
//       } else {
//         if (activeOtp.expiresAt.getTime() !== enforcedExpiry.getTime()) {
//           activeOtp.expiresAt = enforcedExpiry;
//           await activeOtp.save();
//         }
//         await TransportOtp.updateMany(
//           { ...activeOtpQuery, _id: { $ne: existingActiveOtpId } },
//           { status: "CANCELLED" },
//         );
//         return {
//           otpId: existingActiveOtpId.toString(),
//           expiresAt: enforcedExpiry,
//           emailSent: false,
//         };
//       }
//     }

//     console.log("[TRANSPORT_SERVICE] Step 4: Getting business rules...");
//     const rules = await getBusinessRules();
//     console.log("[TRANSPORT_SERVICE] Business rules:", {
//       otpLength: rules.otpLength,
//       otpExpiresInMinutes: rules.otpExpiresInMinutes,
//       otpMaxAttempts: rules.otpMaxAttempts,
//     });

//     console.log("[TRANSPORT_SERVICE] Step 5: Generating OTP...");
//     const otp = generateNumericOtp(rules.otpLength);
//     console.log("[TRANSPORT_SERVICE] ✓ OTP generated:", {
//       length: otp.length,
//     });

//     console.log("[TRANSPORT_SERVICE] Step 6: Cancelling old OTPs...");
//     await TransportOtp.updateMany(
//       { assignmentId: assignment._id, tripType: input.tripType, otpPurpose, status: "ACTIVE" },
//       { status: "CANCELLED" }
//     );
//     console.log("[TRANSPORT_SERVICE] ✓ Old OTPs cancelled");

//     console.log("[TRANSPORT_SERVICE] Step 7: Creating new OTP record...");
//     let record: HydratedDocument<TransportOtpAttrs>;
//     try {
//       record = await TransportOtp.create({
//         assignmentId: assignment._id,
//         rosterId: assignment.rosterId,
//         employeeId: getIdString(assignment.employeeId),
//         driverId: actor.id,
//         tripType: input.tripType,
//         otpPurpose,
//         otpHash: hashOtp(otp),
//         expiresAt: new Date(Date.now() + OTP_VALIDITY_MS),
//         attempts: 0,
//         maxAttempts: rules.otpMaxAttempts,
//         status: "ACTIVE",
//       });
//     } catch (error) {
//       if ((error as { code?: number })?.code !== 11000) throw error;

//       const winningOtp = await TransportOtp.findOne(activeOtpQuery).sort({ createdAt: -1, _id: -1 });
//       if (!winningOtp) throw error;
//       return {
//         otpId: winningOtp._id.toString(),
//         expiresAt: winningOtp.expiresAt,
//         emailSent: false,
//       };
//     }
//     console.log("[TRANSPORT_SERVICE] ✓ OTP record created:", {
//       otpId: record._id.toString(),
//       expiresAt: record.expiresAt,
//     });

//     // 🔥 FIX: Email send KARO, phir status update karo
//     const employee = assignment.employeeId as any;
//     const rawEmployeeEmail = String(employee.email);
//     const employeeEmail = rawEmployeeEmail.replace(/\\@/g, "@").trim();
    
//     console.log("[TRANSPORT_SERVICE] Step 8: Preparing email...");
//     console.log("[TRANSPORT_SERVICE] Employee details:", {
//       employeeId: getIdString(assignment.employeeId),
//       email: rawEmployeeEmail,
//       normalizedEmail: employeeEmail,
//       name: employee.name,
//     });

//     console.log("[TRANSPORT_SERVICE] SMTP Config:", {
//       host: env.smtp?.host,
//       port: env.smtp?.port,
//       user: env.smtp?.user,
//       hasPass: Boolean(env.smtp?.pass),
//       passLength: env.smtp?.pass?.length,
//     });

//     let emailError: string | undefined;
//     let emailResult: any = null;
    
//     // 🔥 CRITICAL: Email send karo pehle
//     console.log("[TRANSPORT_SERVICE] 📧 SENDING EMAIL BEFORE STATUS UPDATE...");
    
//     try {
//       const otpLabel = otpPurpose === "END"
//         ? `End ${input.tripType === "PICKUP" ? "Pickup" : "Drop"}`
//         : input.tripType === "PICKUP" ? "Pickup" : "Start Drop";
//       const emailSubject = `${otpLabel} Transport OTP [${record._id.toString()}]`;
//       const emailText = `Your ${otpLabel.toLowerCase()} transport OTP is: ${otp}\n\nThis OTP expires in 2 hours.\n\nPlease do not share this OTP with anyone.`;
      
//       console.log("[OTP_TRACE] Email send starting", {
//         at: new Date().toISOString(),
//         pid: process.pid,
//         sourceFile: __filename,
//         assignmentId: input.assignmentId,
//         tripType: input.tripType,
//         otpPurpose,
//         validityHours: OTP_VALIDITY_MS / (60 * 60 * 1000),
//         to: employeeEmail,
//         subject: emailSubject,
//       });

//       emailResult = await sendEmail({
//         to: employeeEmail,
//         subject: emailSubject,
//         text: emailText,
//       });

//       console.log("[TRANSPORT_SERVICE] ✅ Email sent successfully!");
//       console.log("[TRANSPORT_SERVICE] Email result:", {
//         messageId: emailResult.messageId,
//         response: emailResult.response,
//         accepted: emailResult.accepted,
//         rejected: emailResult.rejected,
//       });
//       console.log("[OTP_TRACE] Email accepted by SMTP", {
//         at: new Date().toISOString(),
//         pid: process.pid,
//         assignmentId: input.assignmentId,
//         tripType: input.tripType,
//         otpPurpose,
//         subject: emailSubject,
//         messageId: emailResult.messageId,
//       });
      
//     } catch (error) {
//       emailError = error instanceof Error ? error.message : "Email delivery failed.";
//       console.error("[TRANSPORT_SERVICE] ❌ Email failed!");
//       console.error("[TRANSPORT_SERVICE] Email error details:", {
//         error: emailError,
//         stack: error instanceof Error ? error.stack : undefined,
//         code: (error as any).code,
//         command: (error as any).command,
//         response: (error as any).response,
//         responseCode: (error as any).responseCode,
//         to: employeeEmail,
//       });
      
//       // 🔥 FIX: Agar email fail ho, toh OTP status MAT UPDATE KARO
//       await TransportOtp.findByIdAndUpdate(record._id, { status: "CANCELLED" });
//       if (input.tripType === "PICKUP") {
//         assignment.pickupOtpStatus = "FAILED";
//       } else {
//         assignment.dropOtpStatus = "FAILED";
//       }
//       await assignment.save();
//       throw new ApiError(500, `Email delivery failed: ${emailError}`, "EMAIL_FAILED");
//     }

//     // 🔥 FIX: Email send hone ke BAAD hi status update karo
//     console.log("[TRANSPORT_SERVICE] Step 9: Updating assignment status (AFTER email success)...");
//     if (otpPurpose === "END") {
//       console.log("[TRANSPORT_SERVICE] End OTP generated; start OTP status unchanged");
//     } else if (input.tripType === "PICKUP") {
//       assignment.pickupOtpStatus = "GENERATED";
//       console.log("[TRANSPORT_SERVICE] ✓ Pickup OTP status set to GENERATED");
//     } else {
//       assignment.dropOtpStatus = "GENERATED";
//       console.log("[TRANSPORT_SERVICE] ✓ Drop OTP status set to GENERATED");
//     }
//     await assignment.save();
//     console.log("[TRANSPORT_SERVICE] ✓ Assignment saved");

//     console.log("[TRANSPORT_SERVICE] Step 10: Creating employee event...");
//     await createEmployeeEvent(assignment, {
//       eventType: "OTP_GENERATED",
//       tripType: input.tripType,
//       ip,
//       createdBy: actor.id,
//     });
//     console.log("[TRANSPORT_SERVICE] ✓ Employee event created");

//     console.log("[TRANSPORT_SERVICE] Step 11: Logging audit...");
//     await logAudit({
//       actor,
//       action: "OTP_GENERATED",
//       entity: "RosterAssignment",
//       entityId: assignment._id.toString(),
//       ip,
//     });
//     console.log("[TRANSPORT_SERVICE] ✓ Audit logged");

//     console.log("[TRANSPORT_SERVICE] Step 12: Rebuilding daily transport record...");
//     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     console.log("[TRANSPORT_SERVICE] ✓ Daily transport record rebuilt");

//     const result = {
//       otpId: record._id.toString(),
//       expiresAt: record.expiresAt,
//       emailSent: true,
//       emailResult,
//     };

//     console.log("[TRANSPORT_SERVICE] ========== generateOtp() SUCCESS ==========");
//     console.log("[TRANSPORT_SERVICE] Result:", result);
    
//     console.log("[TRANSPORT_SERVICE] OTP sent:", {
//       employeeEmail,
//       assignmentId: assignment._id.toString(),
//     });

//     return result;
    
//   } catch (error) {
//     console.error("[TRANSPORT_SERVICE] ========== generateOtp() ERROR ==========");
//     console.error("[TRANSPORT_SERVICE] Error details:", {
//       error: error instanceof Error ? error.message : String(error),
//       stack: error instanceof Error ? error.stack : undefined,
//       input,
//     });
//     throw error;
//   }
// };

// export const generateOtp = (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
//   const key = `${input.assignmentId}:${input.tripType}:${input.otpPurpose ?? "AUTO"}`;
//   const pending = otpGenerationInFlight.get(key);
//   if (pending) return pending;

//   const generation = generateOtpOnce(input, actor, ip);
//   otpGenerationInFlight.set(key, generation);
//   return generation.finally(() => {
//     if (otpGenerationInFlight.get(key) === generation) otpGenerationInFlight.delete(key);
//   });
// };

// export const verifyOtp = async (input: VerifyOtpInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] verifyOtp() called:", {
//     assignmentId: input.assignmentId,
//     tripType: input.tripType,
//     otpPurpose: input.otpPurpose,
//     actorId: actor.id,
//     ip,
//   });

//   const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
//   assertRosterStatusImported(assignment);
//   const otpPurpose = input.otpPurpose ?? (
//     input.tripType === "PICKUP"
//       ? assignment.pickupOtpStatus === "VERIFIED" ? "END" : "START"
//       : assignment.dropOtpStatus === "VERIFIED" ? "END" : "START"
//   );
//   console.log("[TRANSPORT_SERVICE] Assignment found for verification");

//   const otp = await TransportOtp.findOne({ assignmentId: assignment._id, tripType: input.tripType, otpPurpose, status: "ACTIVE" }).select("+otpHash");
//   if (!otp) {
//     console.error("[TRANSPORT_SERVICE] Active OTP not found");
//     throw new ApiError(404, "Active OTP not found.", "OTP_NOT_FOUND");
//   }

//   console.log("[TRANSPORT_SERVICE] OTP found:", {
//     otpId: otp._id.toString(),
//     tripType: otp.tripType,
//     otpPurpose: otp.otpPurpose,
//     expiresAt: otp.expiresAt,
//     attempts: otp.attempts,
//     maxAttempts: otp.maxAttempts,
//   });

//   if (otp.expiresAt.getTime() <= Date.now()) {
//     otp.status = "EXPIRED";
//     await otp.save();
//     throw new ApiError(400, "OTP has expired. Generate a new OTP.", "OTP_EXPIRED");
//   }

//   console.log("[TRANSPORT_SERVICE] Verifying OTP...");
//   if (otp.otpHash !== hashOtp(input.otp)) {
//     console.log("[TRANSPORT_SERVICE] ❌ Invalid OTP provided");
//     otp.attempts += 1;
//     if (otp.attempts >= otp.maxAttempts) {
//       console.log("[TRANSPORT_SERVICE] OTP locked due to max attempts");
//       otp.status = "LOCKED";
//     }
//     await otp.save();
//     if (otp.status === "LOCKED" && otpPurpose !== "END") {
//       if (input.tripType === "PICKUP") assignment.pickupOtpStatus = "FAILED";
//       else assignment.dropOtpStatus = "FAILED";
//       await assignment.save();
//     }
//     await createEmployeeEvent(assignment, { eventType: "OTP_FAILED", tripType: input.tripType, ip, createdBy: actor.id });
//     throw new ApiError(400, "Invalid OTP.", "OTP_INVALID");
//   }

//   console.log("[TRANSPORT_SERVICE] ✅ OTP verified successfully");
//   otp.status = "VERIFIED";
//   otp.verifiedAt = new Date();
//   await otp.save();

//   const location: LocationCapture = input.location ? { ...input.location, timestamp: input.location.timestamp ?? new Date() } : { timestamp: new Date() };
//   if (location.latitude !== undefined && location.longitude !== undefined) {
//     location.address = location.address ?? await reverseGeocode(location.latitude, location.longitude);
//   }

//   if (input.tripType === "PICKUP" && otpPurpose === "START") {
//     console.log("[TRANSPORT_SERVICE] Updating pickup status");
//     assignment.pickupOtpStatus = "VERIFIED";
//     assignment.pickupStatus = "COMPLETED";
//     assignment.pickupTimestamp = new Date();
//     assignment.pickupIp = ip;
//     assignment.pickupLocationData = location;
//     assignment.startPickupLocation = location;
//   } else if (input.tripType === "PICKUP" && otpPurpose === "END") {
//     assignment.endPickupLocation = location;
//   } else if (input.tripType === "DROP" && otpPurpose === "START") {
//     console.log("[TRANSPORT_SERVICE] Updating drop status");
//     assignment.dropOtpStatus = "VERIFIED";
//     assignment.dropStatus = "COMPLETED";
//     assignment.dropTimestamp = new Date();
//     assignment.dropIp = ip;
//     assignment.dropLocationData = location;
//     assignment.startDropLocation = location;
//   } else {
//     assignment.endDropLocation = location;
//   }

//   // Keep an approved reassignment transport-active through pickup, both end
//   // OTPs, and drop. Its original roster status is still WO/leave.
//   const reassignmentInProgress =
//     assignment.transportStatus === "CAB_ARRANGED" &&
//     (assignment.pickupOtpStatus !== "VERIFIED" || assignment.dropOtpStatus !== "VERIFIED");
//   assignment.transportStatus = reassignmentInProgress
//     ? "CAB_ARRANGED"
//     : deriveCompletedTransportStatus(assignment.pickupOtpStatus, assignment.dropOtpStatus);
//   await assignment.save();
//   console.log("[TRANSPORT_SERVICE] Assignment updated:", {
//     assignmentId: assignment._id.toString(),
//     transportStatus: assignment.transportStatus,
//     pickupOtpStatus: assignment.pickupOtpStatus,
//     dropOtpStatus: assignment.dropOtpStatus,
//   });

//   await createEmployeeEvent(assignment, {
//     eventType: "OTP_VERIFIED",
//     tripType: input.tripType,
//     details: { otpPurpose },
//     location,
//     ip,
//     createdBy: actor.id,
//   });
//   await logAudit({ actor, action: "OTP_VERIFIED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
//   await rebuildDailyTransportRecordForAssignment(assignment._id.toString());

//   console.log("[TRANSPORT_SERVICE] verifyOtp() completed successfully");
//   return assignment;
// };

// export const employeeCalledInformed = async (input: EmployeeInformedInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] employeeCalledInformed() called:", {
//     assignmentId: input.assignmentId,
//     actorId: actor.id,
//     ip,
//   });

//   const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
//   if (!requiresTransport(assignment.rosterStatus)) {
//     throw new ApiError(400, "Called/informed action is only valid for Present roster rows.", "INVALID_ROSTER_STATUS");
//   }

//   console.log("[TRANSPORT_SERVICE] Marking employee as informed");
//   assignment.calledInformed = true;
//   assignment.calledInformedAt = new Date();
//   assignment.calledInformedBy = actor.id as never;
//   assignment.transportStatus = "L";
//   assignment.exceptionReason = input.reason.trim();
//   assignment.exceptionComment = input.comment?.trim() || undefined;
//   assignment.pickupStatus = "SKIPPED";
//   assignment.dropStatus = "NOT_REQUIRED";
//   assignment.pickupOtpStatus = assignment.pickupOtpStatus === "VERIFIED" ? "VERIFIED" : "NOT_REQUIRED";
//   assignment.dropOtpStatus = "NOT_REQUIRED";
//   await assignment.save();

//   await createEmployeeEvent(assignment, {
//     eventType: "EMPLOYEE_INFORMED",
//     details: { reason: assignment.exceptionReason, comment: assignment.exceptionComment },
//     ip,
//     createdBy: actor.id,
//   });
//   await logAudit({ actor, action: "EMPLOYEE_INFORMED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
//   await rebuildDailyTransportRecordForAssignment(assignment._id.toString());

//   console.log("[TRANSPORT_SERVICE] employeeCalledInformed() completed");
//   return assignment;
// };

// const ensureEmployeeOwnsAssignment = async (assignmentId: string, actor: AuthUser) => {
//   console.log("[TRANSPORT_SERVICE] ensureEmployeeOwnsAssignment() called:", {
//     assignmentId,
//     actorId: actor.id,
//     actorEmployeeId: actor.employeeId,
//   });

//   const assignment = await RosterAssignment.findById(assignmentId).populate("employeeId").populate("rosterId");
//   const employee = assignment?.employeeId as any;
//   if (!assignment || employee?.employeeId !== actor.employeeId) {
//     console.error("[TRANSPORT_SERVICE] Assignment not owned by employee");
//     throw new ApiError(404, "Roster assignment not found for this employee.", "ROSTER_ASSIGNMENT_NOT_FOUND");
//   }
//   await assertPublished(getIdString(assignment.rosterId));
//   return assignment;
// };

// export const createTransportRequest = async (input: CreateTransportRequestInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] createTransportRequest() called:", {
//     assignmentId: input.assignmentId,
//     requestType: input.requestType,
//     actorId: actor.id,
//   });

//   const assignment = await ensureEmployeeOwnsAssignment(input.assignmentId, actor);
//   const rules = await getBusinessRules();
//   const isPresentRoster = requiresTransport(assignment.rosterStatus);

//   if (input.requestType === "PICKUP_DISCONTINUATION" && !isPresentRoster) {
//     throw new ApiError(400, "Pickup discontinuation is only valid for present roster rows.", "INVALID_ROSTER_STATUS");
//   }
//   if (input.requestType === "CAB_REASSIGNMENT" && isPresentRoster) {
//     throw new ApiError(400, "Cab reassignment is only valid for week off or leave rows.", "INVALID_ROSTER_STATUS");
//   }

//   const deadlineBase = input.requestType === "CAB_ARRANGEMENT" ? assignment.shiftStartDateTime : assignment.pickupDateTime;
//   const deadlineHours =
//     input.requestType === "CAB_ARRANGEMENT" ? rules.cabArrangementDeadlineHours : rules.pickupDiscontinuationDeadlineHours;
//   if (Date.now() > deadlineBase.getTime() - deadlineHours * 60 * 60 * 1000) {
//     throw new ApiError(400, "The request deadline has passed.", "REQUEST_DEADLINE_PASSED");
//   }

//   const request = await TransportRequest.create({
//     requestType: input.requestType,
//     status: "PENDING",
//     employeeId: getIdString(assignment.employeeId),
//     assignmentId: assignment._id,
//     rosterId: assignment.rosterId,
//     rosterDate: assignment.rosterDate,
//     reason: input.reason.trim(),
//     comment: input.comment?.trim(),
//   });

//   console.log("[TRANSPORT_SERVICE] Request scope created", {
//     requestId: request._id.toString(),
//     requestType: request.requestType,
//     status: request.status,
//     assignmentId: assignment._id.toString(),
//     rosterId: getIdString(assignment.rosterId),
//     rosterDate: assignment.rosterDate.toISOString(),
//   });

//   await logAudit({ actor, action: `${input.requestType}_REQUEST_CREATED`, entity: "TransportRequest", entityId: request._id.toString(), ip });
//   console.log("[TRANSPORT_SERVICE] Transport request created:", request._id.toString());
//   return request;
// };

// export const listTransportRequests = async (query: { status?: string; requestType?: string; requestTypes?: string; history?: "true" | "false"; search?: string; page: number; limit: number }) => {
//   console.log("[TRANSPORT_SERVICE] listTransportRequests() called:", query);

//   const filter: Record<string, unknown> = {};
//   if (query.status) filter.status = query.status;
//   if (query.requestType) filter.requestType = query.requestType;
//   if (query.requestTypes) {
//     filter.requestType = { $in: query.requestTypes.split(",").filter(Boolean) };
//   }
//   if (query.history === "true") filter.status = { $ne: "PENDING" };
//   if (query.search) {
//     const escapedSearch = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
//     const matchingEmployees = await Employee.find({
//       $or: [
//         { name: { $regex: escapedSearch, $options: "i" } },
//         { pseudoName: { $regex: escapedSearch, $options: "i" } },
//         { employeeId: { $regex: escapedSearch, $options: "i" } },
//       ],
//     }).select("_id");
//     filter.employeeId = { $in: matchingEmployees.map((employee) => employee._id) };
//   }
//   const skip = (query.page - 1) * query.limit;
//   const [items, total] = await Promise.all([
//     TransportRequest.find(filter).populate("employeeId").populate("assignmentId").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
//     TransportRequest.countDocuments(filter),
//   ]);

//   console.log("[TRANSPORT_SERVICE] Found requests:", items.length, "Total:", total);
//   return { items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
// };

// export const reviewTransportRequest = async (id: string, input: ReviewTransportRequestInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] reviewTransportRequest() called:", {
//     requestId: id,
//     status: input.status,
//     actorId: actor.id,
//   });

//   const request = await TransportRequest.findById(id);
//   if (!request) throw new ApiError(404, "Transport request not found.", "TRANSPORT_REQUEST_NOT_FOUND");
//   const oldValue = request.toObject();
//   request.status = input.status;
//   request.reviewedBy = actor.id as never;
//   request.reviewedAt = new Date();
//   request.reviewComment = input.reviewComment?.trim();
//   await request.save();

//   console.log("[TRANSPORT_SERVICE] Request scope reviewed", {
//     requestId: request._id.toString(),
//     requestType: request.requestType,
//     status: request.status,
//     assignmentId: request.assignmentId.toString(),
//     rosterId: request.rosterId.toString(),
//     rosterDate: request.rosterDate.toISOString(),
//   });

//   if (request.requestType === "PICKUP_DISCONTINUATION" && input.status === "APPROVED") {
//     console.log("[TRANSPORT_SERVICE] Processing PICKUP_DISCONTINUATION approval");
//     const assignment = await RosterAssignment.findById(request.assignmentId);
//     if (assignment) {
//       assignment.transportStatus = "L";
//       assignment.exceptionReason = "Pickup discontinuation approved";
//       assignment.exceptionComment = request.reviewComment;
//       assignment.pickupStatus = "NOT_REQUIRED";
//       assignment.dropStatus = "NOT_REQUIRED";
//       assignment.pickupOtpStatus = "NOT_REQUIRED";
//       assignment.dropOtpStatus = "NOT_REQUIRED";
//       await assignment.save();
//       await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     }
//   } else if (request.requestType === "CAB_REASSIGNMENT" && input.status === "APPROVED") {
//     console.log("[TRANSPORT_SERVICE] Processing CAB_REASSIGNMENT approval");
//     const assignment = await RosterAssignment.findById(request.assignmentId);
//     if (assignment) {
//       assignment.transportStatus = "CAB_ARRANGED";
//       assignment.exceptionReason = "Cab reassignment approved";
//       assignment.exceptionComment = request.reviewComment;
//       assignment.pickupStatus = "NOT_STARTED";
//       assignment.dropStatus = "NOT_STARTED";
//       assignment.pickupOtpStatus = "NOT_GENERATED";
//       assignment.dropOtpStatus = "NOT_GENERATED";
//       await assignment.save();
//       await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     }
//   }

//   await logAudit({ 
//     actor, 
//     action: `${request.requestType}_REQUEST_${input.status}`, 
//     entity: "TransportRequest", 
//     entityId: request._id.toString(), 
//     oldValue, 
//     newValue: request.toObject(), 
//     ip 
//   });

//   console.log("[TRANSPORT_SERVICE] Request reviewed:", request._id.toString());
//   return request;
// };




import crypto from "node:crypto";
import mongoose, { type HydratedDocument } from "mongoose";
import { env } from "../config/env";
import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
import { Employee } from "../models/Employee";
import { RosterAssignment, type LocationCapture } from "../models/RosterAssignment";
import { TransportOtp, type TransportOtpAttrs } from "../models/TransportOtp";
import { TransportRequest } from "../models/TransportRequest";
import { TripRecord, type TripType } from "../models/TripRecord";
import { WeeklyRoster } from "../models/WeeklyRoster";
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
import { sendEmail } from "./emailService";
import { getBusinessRules, isOfficeIp } from "./settingsService";
import { deriveCompletedTransportStatus, requiresTransport } from "./transportRules";
import type { AuthUser } from "../models/User";
import type {
  CreateTransportRequestInput,
  EmployeeInformedInput,
  GenerateOtpInput,
  ReviewTransportRequestInput,
  StartTripInput,
  VerifyOtpInput,
} from "../validators/transportSchemas";

console.log("[TRANSPORT_SERVICE] Module loaded at", new Date().toISOString());

const toDateOnly = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
const toDateRange = (value: Date) => {
  const start = toDateOnly(value);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};
const getIdString = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "_id" in value) return String((value as { _id: unknown })._id);
  return String(value);
};

  
const requiresAssignedTransport = (assignment: {
  rosterStatus: Parameters<typeof requiresTransport>[0];
  transportStatus: string;
  exceptionReason?: string;         
  pickupOtpStatus: string;
  dropOtpStatus: string;
}): boolean => {
  if (requiresTransport(assignment.rosterStatus) || assignment.transportStatus === "CAB_ARRANGED") return true;

 
  return Boolean(assignment.exceptionReason?.toLowerCase().includes("cab reassignment approved"));
};
const hashOtp = (otp: string) => crypto.createHmac("sha256", env.jwtSecret).update(otp).digest("hex");
const OTP_VALIDITY_MS = 2 * 60 * 60 * 1000;
const otpGenerationInFlight = new Map<string, Promise<any>>();
const generateNumericOtp = (length: number) => {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(crypto.randomInt(min, max));
};

console.log("[TRANSPORT_SERVICE] Helper functions defined");

const assertPublished = async (rosterId: string) => {
  console.log("[TRANSPORT_SERVICE] assertPublished() called for rosterId:", rosterId);
  const roster = await WeeklyRoster.findById(rosterId);
  if (!roster || roster.status !== "PUBLISHED") {
    console.error("[TRANSPORT_SERVICE] Roster not published:", { rosterId, found: !!roster, status: roster?.status });
    throw new ApiError(400, "Only published roster assignments can be operated.", "ROSTER_NOT_PUBLISHED");
  }
  console.log("[TRANSPORT_SERVICE] Roster is published:", rosterId);
};

const assertRosterStatusImported = (assignment: { rosterStatusImported?: boolean }) => {
  if (!assignment.rosterStatusImported) {
    throw new ApiError(400, "Roster status has not been uploaded for this employee.", "ROSTER_STATUS_NOT_IMPORTED");
  }
};

const ensureDriverAssignment = async (assignmentId: string, driverId: string) => {
  console.log("[TRANSPORT_SERVICE] ensureDriverAssignment() called:", { assignmentId, driverId });
  const assignment = await RosterAssignment.findOne({ _id: assignmentId, driverId, status: "ASSIGNED" })
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId");
  if (!assignment) {
    console.error("[TRANSPORT_SERVICE] Assignment not found:", { assignmentId, driverId });
    throw new ApiError(404, "Roster assignment not found for this driver.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  console.log("[TRANSPORT_SERVICE] Assignment found:", {
    assignmentId: assignment._id.toString(),
    rosterId: getIdString(assignment.rosterId),
    employeeId: getIdString(assignment.employeeId),
  });
  await assertPublished(getIdString(assignment.rosterId));
  return assignment;
};

const findDriverGroupAssignments = async (input: StartTripInput, driverId: string) => {
  console.log("[TRANSPORT_SERVICE] findDriverGroupAssignments() called:", { driverId, input });
  const { start, end } = toDateRange(input.rosterDate);
  console.log("[TRANSPORT_SERVICE] Date range:", { start, end });

  const assignments = await RosterAssignment.find({
    driverId,
    status: "ASSIGNED",
    rosterDate: { $gte: start, $lt: end },
  })
    .populate("rosterId")
    .sort({ pickupDateTime: 1 });

  console.log("[TRANSPORT_SERVICE] Found assignments count:", assignments.length);

  const publishedAssignments = assignments.filter((assignment) => {
    const roster = assignment.rosterId as any;
    return roster?.status === "PUBLISHED";
  });

  console.log("[TRANSPORT_SERVICE] Published assignments count:", publishedAssignments.length);

  const targetKey = [toDateOnly(input.rosterDate).toISOString().slice(0, 10), input.shiftId, input.cabId, input.routeId].join("|");
  const grouped = new Map<string, typeof publishedAssignments>();
  publishedAssignments.forEach((assignment) => {
    const key = [
      toDateOnly(assignment.rosterDate).toISOString().slice(0, 10),
      getIdString(assignment.shiftId),
      getIdString(assignment.cabId),
      getIdString(assignment.routeId),
    ].join("|");
    const list = grouped.get(key) ?? [];
    list.push(assignment);
    grouped.set(key, list);
  });

  console.log("[TRANSPORT_SERVICE] Grouped assignments:", {
    targetKey,
    groupCount: grouped.size,
    keys: Array.from(grouped.keys()),
  });

  const resolvedAssignments = grouped.get(targetKey) ?? (grouped.size === 1 ? Array.from(grouped.values())[0] : []);

  if (resolvedAssignments.length === 0) {
    console.error("[TRANSPORT_SERVICE] No assignments found for trip");
    throw new ApiError(404, "No roster assignments found for this trip.", "TRIP_ASSIGNMENTS_NOT_FOUND");
  }

  if (resolvedAssignments.some((assignment) => !assignment.rosterStatusImported)) {
    throw new ApiError(400, "Roster status has not been uploaded for all employees in this trip.", "ROSTER_STATUS_NOT_IMPORTED");
  }

  console.log("[TRANSPORT_SERVICE] Resolved assignments count:", resolvedAssignments.length);
  await assertPublished(getIdString(resolvedAssignments[0].rosterId));
  return resolvedAssignments;
};

const createEmployeeEvent = async (assignment: any, input: {
  eventType: "OTP_GENERATED" | "OTP_VERIFIED" | "OTP_FAILED" | "EMPLOYEE_INFORMED" | "NCNS_CREATED" | "STATUS_CHANGED";
  tripType?: TripType;
  tripId?: string;
  details?: unknown;
  location?: LocationCapture;
  ip?: string;
  createdBy?: string;
}) => {
  console.log("[TRANSPORT_SERVICE] createEmployeeEvent() called:", {
    assignmentId: assignment._id.toString(),
    eventType: input.eventType,
    tripType: input.tripType,
  });
  return EmployeeTransportEvent.create({
    assignmentId: assignment._id,
    rosterId: assignment.rosterId,
    rosterDate: assignment.rosterDate,
    employeeId: assignment.employeeId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
    shiftId: assignment.shiftId,
    eventType: input.eventType,
    tripType: input.tripType,
    tripId: input.tripId,
    details: input.details,
    location: input.location,
    ip: input.ip,
    createdBy: input.createdBy,
  });
};

const reverseGeocode = async (latitude: number, longitude: number): Promise<string | undefined> => {
  try {
    const query = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude) });
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
      headers: { "User-Agent": "TransportTracker/1.0" },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return undefined;
    const result = (await response.json()) as { display_name?: string };
    return result.display_name?.trim() || undefined;
  } catch {
    return undefined;
  }
};

export const startTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] startTrip() called:", {
    actorId: actor.id,
    tripType: input.tripType,
    ip,
    rosterDate: input.rosterDate,
  });

  const assignments = await findDriverGroupAssignments(input, actor.id);
  console.log("[TRANSPORT_SERVICE] Found assignments for trip:", assignments.length);

  if (input.tripType === "DROP" && !(await isOfficeIp(ip))) {
    console.error("[TRANSPORT_SERVICE] Office IP required for drop trip");
    throw new ApiError(403, "Please reach the office to start the drop trip.", "OFFICE_IP_REQUIRED");
  }

  const first = assignments[0];
  const tripFilter = {
    rosterDate: first.rosterDate,
    shiftId: first.shiftId,
    driverId: first.driverId,
    cabId: first.cabId,
    routeId: first.routeId,
    tripType: input.tripType,
  };

  console.log("[TRANSPORT_SERVICE] Trip filter:", tripFilter);

  const existingTrip = await TripRecord.findOne(tripFilter);
  if (existingTrip && ["IN_PROGRESS", "COMPLETED"].includes(existingTrip.status)) {
    console.error("[TRANSPORT_SERVICE] Trip already started:", existingTrip.status);
    throw new ApiError(
      409,
      `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} trip has already been started.`,
      "TRIP_ALREADY_STARTED",
    );
  }

  console.log("[TRANSPORT_SERVICE] Creating/updating trip...");
  const trip = await TripRecord.findOneAndUpdate(
    tripFilter,
    {
      rosterId: first.rosterId,
      rosterDate: first.rosterDate,
      shiftId: first.shiftId,
      driverId: first.driverId,
      cabId: first.cabId,
      routeId: first.routeId,
      tripType: input.tripType,
      status: "IN_PROGRESS",
      startTimestamp: new Date(),
      startIp: ip,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  console.log("[TRANSPORT_SERVICE] Trip started:", trip._id.toString());

  const update = input.tripType === "PICKUP" ? { pickupStatus: "IN_PROGRESS" } : { dropStatus: "IN_PROGRESS" };
  const transportAssignments = assignments.filter(requiresAssignedTransport);
  console.log("[TRANSPORT_SERVICE] Updating assignments count:", transportAssignments.length);

  await RosterAssignment.updateMany(
    { _id: { $in: transportAssignments.map((assignment) => assignment._id) } },
    update,
  );

  await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
  await logAudit({ actor, action: `${input.tripType}_TRIP_STARTED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  
  console.log("[TRANSPORT_SERVICE] startTrip() completed successfully");
  return trip;
};

export const endTrip = async (input: StartTripInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] endTrip() called:", {
    actorId: actor.id,
    tripType: input.tripType,
    ip,
    rosterDate: input.rosterDate,
  });

  const assignments = await findDriverGroupAssignments(input, actor.id);
  console.log("[TRANSPORT_SERVICE] Found assignments for trip end:", assignments.length);

  if (input.tripType === "PICKUP" && !(await isOfficeIp(ip))) {
    console.error("[TRANSPORT_SERVICE] Office IP required for pickup trip end");
    throw new ApiError(403, "Please reach the office to end this trip.", "OFFICE_IP_REQUIRED");
  }

  const first = assignments[0];
  const trip = await TripRecord.findOne({
    rosterDate: first.rosterDate,
    shiftId: first.shiftId,
    driverId: first.driverId,
    cabId: first.cabId,
    routeId: first.routeId,
    tripType: input.tripType,
  });

  if (!trip || trip.status !== "IN_PROGRESS") {
    console.error("[TRANSPORT_SERVICE] Trip not in progress:", { found: !!trip, status: trip?.status });
    throw new ApiError(400, "Trip is not in progress.", "TRIP_NOT_IN_PROGRESS");
  }

  console.log("[TRANSPORT_SERVICE] Ending trip:", trip._id.toString());
  trip.status = "COMPLETED";
  trip.endTimestamp = new Date();
  trip.endIp = ip;
  await trip.save();

  console.log("[TRANSPORT_SERVICE] Processing assignments...");
  for (const assignment of assignments) {
    if (!requiresAssignedTransport(assignment)) continue;
    console.log("[TRANSPORT_SERVICE] Processing assignment:", assignment._id.toString());

    if (input.tripType === "PICKUP") {
      if (assignment.pickupOtpStatus !== "VERIFIED" && !assignment.calledInformed) {
        console.log("[TRANSPORT_SERVICE] Creating NCNS for assignment:", assignment._id.toString());
        assignment.transportStatus = "NCNS";
        assignment.ncnsTimestamp = new Date();
        assignment.pickupStatus = "SKIPPED";
        assignment.dropStatus = "NOT_REQUIRED";
        assignment.dropOtpStatus = "NOT_REQUIRED";
        await createEmployeeEvent(assignment, {
          eventType: "NCNS_CREATED",
          tripType: "PICKUP",
          tripId: trip._id.toString(),
          ip,
          createdBy: actor.id,
          details: { reason: "No pickup OTP and no informed exception." },
        });
      } else if (assignment.pickupOtpStatus === "VERIFIED") {
        console.log("[TRANSPORT_SERVICE] Pickup completed for assignment:", assignment._id.toString());
        assignment.pickupStatus = "COMPLETED";
      }
    } else if (assignment.dropOtpStatus === "VERIFIED") {
      console.log("[TRANSPORT_SERVICE] Drop completed for assignment:", assignment._id.toString());
      assignment.dropStatus = "COMPLETED";
    }
    await assignment.save();
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
  }

  await logAudit({ actor, action: `${input.tripType}_TRIP_ENDED`, entity: "TripRecord", entityId: trip._id.toString(), ip });
  console.log("[TRANSPORT_SERVICE] endTrip() completed successfully");
  return trip;
};

// export const generateOtp = async (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
//   console.log("[TRANSPORT_SERVICE] ========== generateOtp() START ==========");
//   console.log("[TRANSPORT_SERVICE] Input:", {
//     assignmentId: input.assignmentId,
//     tripType: input.tripType,
//     actorId: actor.id,
//     ip,
//   });

//   try {
//     console.log("[TRANSPORT_SERVICE] Step 1: Ensuring driver assignment...");
//     const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
//     console.log("[TRANSPORT_SERVICE] ✓ Assignment found:", {
//       assignmentId: assignment._id.toString(),
//       rosterStatus: assignment.rosterStatus,
//       transportStatus: assignment.transportStatus,
//       employeeId: getIdString(assignment.employeeId),
//     });

//     console.log("[TRANSPORT_SERVICE] Step 2: Checking if transport is required...");
//     if (!requiresTransport(assignment.rosterStatus)) {
//       console.error("[TRANSPORT_SERVICE] ✗ Transport not required for this roster status");
//       throw new ApiError(400, "OTP is not required for this roster status.", "OTP_NOT_REQUIRED");
//     }
//     console.log("[TRANSPORT_SERVICE] ✓ Transport is required");

//     console.log("[TRANSPORT_SERVICE] Step 3: Checking exceptions...");
//     if (assignment.transportStatus === "NCNS" || assignment.calledInformed) {
//       console.error("[TRANSPORT_SERVICE] ✗ Exception exists:", {
//         transportStatus: assignment.transportStatus,
//         calledInformed: assignment.calledInformed,
//       });
//       throw new ApiError(400, "OTP cannot be generated after an exception or NCNS.", "OTP_NOT_ALLOWED");
//     }
//     console.log("[TRANSPORT_SERVICE] ✓ No exceptions found");

//     console.log("[TRANSPORT_SERVICE] Step 4: Getting business rules...");
//     const rules = await getBusinessRules();
//     console.log("[TRANSPORT_SERVICE] Business rules:", {
//       otpLength: rules.otpLength,
//       otpExpiresInMinutes: rules.otpExpiresInMinutes,
//       otpMaxAttempts: rules.otpMaxAttempts,
//     });

//     console.log("[TRANSPORT_SERVICE] Step 5: Generating OTP...");
//     const otp = generateNumericOtp(rules.otpLength);
//     console.log("[TRANSPORT_SERVICE] ✓ OTP generated:", {
//       otp,
//       length: otp.length,
//       type: typeof otp,
//     });

//     console.log("[TRANSPORT_SERVICE] Step 6: Cancelling old OTPs...");
//     await TransportOtp.updateMany(
//       { assignmentId: assignment._id, tripType: input.tripType, status: "ACTIVE" },
//       { status: "CANCELLED" }
//     );
//     console.log("[TRANSPORT_SERVICE] ✓ Old OTPs cancelled");

//     console.log("[TRANSPORT_SERVICE] Step 7: Creating new OTP record...");
//     const record = await TransportOtp.create({
//       assignmentId: assignment._id,
//       rosterId: assignment.rosterId,
//       employeeId: getIdString(assignment.employeeId),
//       driverId: actor.id,
//       tripType: input.tripType,
//       otpHash: hashOtp(otp),
//       expiresAt: new Date(Date.now() + rules.otpExpiresInMinutes * 60 * 1000),
//       attempts: 0,
//       maxAttempts: rules.otpMaxAttempts,
//       status: "ACTIVE",
//     });
//     console.log("[TRANSPORT_SERVICE] ✓ OTP record created:", {
//       otpId: record._id.toString(),
//       expiresAt: record.expiresAt,
//     });

//     console.log("[TRANSPORT_SERVICE] Step 8: Updating assignment status...");
//     if (input.tripType === "PICKUP") {
//       assignment.pickupOtpStatus = "GENERATED";
//       console.log("[TRANSPORT_SERVICE] ✓ Pickup OTP status set to GENERATED");
//     } else {
//       assignment.dropOtpStatus = "GENERATED";
//       console.log("[TRANSPORT_SERVICE] ✓ Drop OTP status set to GENERATED");
//     }
//     await assignment.save();
//     console.log("[TRANSPORT_SERVICE] ✓ Assignment saved");

//     const employee = assignment.employeeId as any;
//     const rawEmployeeEmail = String(employee.email);
//     const employeeEmail = rawEmployeeEmail.replace(/\\@/g, "@").trim();
//     console.log("[TRANSPORT_SERVICE] Step 9: Preparing email...");
//     console.log("[TRANSPORT_SERVICE] Employee details:", {
//       employeeId: getIdString(assignment.employeeId),
//       email: rawEmployeeEmail,
//       normalizedEmail: employeeEmail,
//       emailHasBackslash: rawEmployeeEmail.includes("\\"),
//       emailTrimmed: rawEmployeeEmail.trim(),
//       name: employee.name,
//       department: employee.department,
//     });
//     console.log("[TRANSPORT_SERVICE] Email recipient sanity check:", {
//       containsAt: employeeEmail.includes("@"),
//       containsBackslash: employeeEmail.includes("\\"),
//       hasLeadingOrTrailingSpaces: rawEmployeeEmail !== rawEmployeeEmail.trim(),
//       normalizedRecipient: employeeEmail,
//     });

//     let emailError: string | undefined;
//     try {
//       console.log("[TRANSPORT_SERVICE] 📧 ABOUT TO SEND EMAIL...");
//       console.log("[TRANSPORT_SERVICE] Email details:", {
//         to: employeeEmail,
//         subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
//         text: `Your ${input.tripType.toLowerCase()} transport OTP is ${otp}. It expires in ${rules.otpExpiresInMinutes} minutes.`,
//       });

//       const emailResult = await sendEmail({
//         to: employeeEmail,
//         subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
//         text: `Your ${input.tripType.toLowerCase()} transport OTP is ${otp}. It expires in ${rules.otpExpiresInMinutes} minutes.`,
//       });

//       console.log("[TRANSPORT_SERVICE] ✅ Email sent successfully!");
//       console.log("[TRANSPORT_SERVICE] Email result:", {
//         messageId: emailResult.messageId,
//         response: emailResult.response,
//         accepted: emailResult.accepted,
//         rejected: emailResult.rejected,
//       });
//     } catch (error) {
//       emailError = error instanceof Error ? error.message : "Email delivery failed.";
//       console.error("[TRANSPORT_SERVICE] ❌ Email failed!");
//       console.error("[TRANSPORT_SERVICE] Email error details:", {
//         error: emailError,
//         stack: error instanceof Error ? error.stack : undefined,
//         to: employeeEmail,
//         subject: `${input.tripType === "PICKUP" ? "Pickup" : "Drop"} transport OTP`,
//       });
//     }

//     console.log("[TRANSPORT_SERVICE] Step 10: Creating employee event...");
//     await createEmployeeEvent(assignment, {
//       eventType: "OTP_GENERATED",
//       tripType: input.tripType,
//       ip,
//       createdBy: actor.id,
//     });
//     console.log("[TRANSPORT_SERVICE] ✓ Employee event created");

//     console.log("[TRANSPORT_SERVICE] Step 11: Logging audit...");
//     await logAudit({
//       actor,
//       action: "OTP_GENERATED",
//       entity: "RosterAssignment",
//       entityId: assignment._id.toString(),
//       ip,
//     });
//     console.log("[TRANSPORT_SERVICE] ✓ Audit logged");

//     console.log("[TRANSPORT_SERVICE] Step 12: Rebuilding daily transport record...");
//     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     console.log("[TRANSPORT_SERVICE] ✓ Daily transport record rebuilt");

//     const result = {
//       otpId: record._id.toString(),
//       expiresAt: record.expiresAt,
//       emailSent: !emailError,
//       emailError,
//     };

//     console.log("[TRANSPORT_SERVICE] ========== generateOtp() SUCCESS ==========");
//     console.log("[TRANSPORT_SERVICE] Result:", result);
    
//     // Log OTP separately for easy debugging
//     console.log("[TRANSPORT_SERVICE] 🔑 OTP for debugging:", {
//       otp,
//       employeeEmail,
//       assignmentId: assignment._id.toString(),
//     });

//     return result;
//   } catch (error) {
//     console.error("[TRANSPORT_SERVICE] ========== generateOtp() ERROR ==========");
//     console.error("[TRANSPORT_SERVICE] Error details:", {
//       error: error instanceof Error ? error.message : String(error),
//       stack: error instanceof Error ? error.stack : undefined,
//       input,
//     });
//     throw error;
//   }
// };



const generateOtpOnce = async (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] ========== generateOtp() START ==========");
  console.log("[TRANSPORT_SERVICE] Input:", {
    assignmentId: input.assignmentId,
    tripType: input.tripType,
    actorId: actor.id,
    ip,
  });

  try {
    console.log("[TRANSPORT_SERVICE] Step 1: Ensuring driver assignment...");
    const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
    assertRosterStatusImported(assignment);
    const otpPurpose = input.otpPurpose ?? (
      input.tripType === "PICKUP"
        ? assignment.pickupOtpStatus === "VERIFIED" ? "END" : "START"
        : assignment.dropOtpStatus === "VERIFIED" ? "END" : "START"
    );
    console.log("[OTP_TRACE] Stage resolved", {
      at: new Date().toISOString(),
      pid: process.pid,
      cwd: process.cwd(),
      sourceFile: __filename,
      assignmentId: input.assignmentId,
      tripType: input.tripType,
      requestedPurpose: input.otpPurpose ?? "INFERRED",
      resolvedPurpose: otpPurpose,
      source: actor.name === "Automatic OTP Scheduler" ? "SCHEDULER" : "API",
      validityHours: OTP_VALIDITY_MS / (60 * 60 * 1000),
    });
    console.log("[TRANSPORT_SERVICE] ✓ Assignment found:", {
      assignmentId: assignment._id.toString(),
      rosterStatus: assignment.rosterStatus,
      transportStatus: assignment.transportStatus,
      employeeId: getIdString(assignment.employeeId),
    });

    console.log("[TRANSPORT_SERVICE] Step 2: Checking if transport is required...");
    if (!requiresAssignedTransport(assignment)) {
      console.error("[TRANSPORT_SERVICE] ✗ Transport not required for this roster status");
      throw new ApiError(400, "OTP is not required for this roster status.", "OTP_NOT_REQUIRED");
    }
    console.log("[TRANSPORT_SERVICE] ✓ Transport is required");

    // Covers reassignments approved before this flow was introduced, whose
    // original WO/leave state may still have NOT_REQUIRED leg statuses.
    if (assignment.transportStatus === "CAB_ARRANGED") {
      let assignmentUpdated = false;
      if (assignment.pickupStatus === "NOT_REQUIRED") {
        assignment.pickupStatus = "NOT_STARTED";
        assignmentUpdated = true;
      }
      if (assignment.dropStatus === "NOT_REQUIRED") {
        assignment.dropStatus = "NOT_STARTED";
        assignmentUpdated = true;
      }
      if (assignment.pickupOtpStatus === "NOT_REQUIRED") {
        assignment.pickupOtpStatus = "NOT_GENERATED";
        assignmentUpdated = true;
      }
      if (assignment.dropOtpStatus === "NOT_REQUIRED") {
        assignment.dropOtpStatus = "NOT_GENERATED";
        assignmentUpdated = true;
      }
      if (assignmentUpdated) await assignment.save();
    }

    console.log("[TRANSPORT_SERVICE] Step 3: Checking exceptions...");
    if (assignment.transportStatus === "NCNS" || assignment.calledInformed) {
      console.error("[TRANSPORT_SERVICE] ✗ Exception exists:", {
        transportStatus: assignment.transportStatus,
        calledInformed: assignment.calledInformed,
      });
      throw new ApiError(400, "OTP cannot be generated after an exception or NCNS.", "OTP_NOT_ALLOWED");
    }
    console.log("[TRANSPORT_SERVICE] ✓ No exceptions found");

    const activeOtpQuery = {
      assignmentId: assignment._id,
      tripType: input.tripType,
      otpPurpose,
      status: "ACTIVE" as const,
    };
    const existingActiveOtp = await TransportOtp.findOne(activeOtpQuery).sort({ createdAt: -1, _id: -1 });
    if (existingActiveOtp) {
      const activeOtp = existingActiveOtp as any;
      const existingActiveOtpId = activeOtp._id as mongoose.Types.ObjectId;
      const issuedAt = activeOtp.createdAt instanceof Date ? activeOtp.createdAt : new Date();
      const enforcedExpiry = new Date(issuedAt.getTime() + OTP_VALIDITY_MS);
      if (enforcedExpiry.getTime() <= Date.now()) {
        activeOtp.status = "EXPIRED";
        await activeOtp.save();
      } else {
        if (activeOtp.expiresAt.getTime() !== enforcedExpiry.getTime()) {
          activeOtp.expiresAt = enforcedExpiry;
          await activeOtp.save();
        }
        await TransportOtp.updateMany(
          { ...activeOtpQuery, _id: { $ne: existingActiveOtpId } },
          { status: "CANCELLED" },
        );
        return {
          otpId: existingActiveOtpId.toString(),
          expiresAt: enforcedExpiry,
          emailSent: false,
        };
      }
    }

    console.log("[TRANSPORT_SERVICE] Step 4: Getting business rules...");
    const rules = await getBusinessRules();
    console.log("[TRANSPORT_SERVICE] Business rules:", {
      otpLength: rules.otpLength,
      otpExpiresInMinutes: rules.otpExpiresInMinutes,
      otpMaxAttempts: rules.otpMaxAttempts,
    });

    console.log("[TRANSPORT_SERVICE] Step 5: Generating OTP...");
    const otp = generateNumericOtp(rules.otpLength);
    console.log("[TRANSPORT_SERVICE] ✓ OTP generated:", {
      length: otp.length,
    });

    console.log("[TRANSPORT_SERVICE] Step 6: Cancelling old OTPs...");
    await TransportOtp.updateMany(
      { assignmentId: assignment._id, tripType: input.tripType, otpPurpose, status: "ACTIVE" },
      { status: "CANCELLED" }
    );
    console.log("[TRANSPORT_SERVICE] ✓ Old OTPs cancelled");

    console.log("[TRANSPORT_SERVICE] Step 7: Creating new OTP record...");
    let record: HydratedDocument<TransportOtpAttrs>;
    try {
      record = await TransportOtp.create({
        assignmentId: assignment._id,
        rosterId: assignment.rosterId,
        employeeId: getIdString(assignment.employeeId),
        driverId: actor.id,
        tripType: input.tripType,
        otpPurpose,
        otpHash: hashOtp(otp),
        expiresAt: new Date(Date.now() + OTP_VALIDITY_MS),
        attempts: 0,
        maxAttempts: rules.otpMaxAttempts,
        status: "ACTIVE",
      });
    } catch (error) {
      if ((error as { code?: number })?.code !== 11000) throw error;

      const winningOtp = await TransportOtp.findOne(activeOtpQuery).sort({ createdAt: -1, _id: -1 });
      if (!winningOtp) throw error;
      return {
        otpId: winningOtp._id.toString(),
        expiresAt: winningOtp.expiresAt,
        emailSent: false,
      };
    }
    console.log("[TRANSPORT_SERVICE] ✓ OTP record created:", {
      otpId: record._id.toString(),
      expiresAt: record.expiresAt,
    });

   
    const employee = assignment.employeeId as any;
    const rawEmployeeEmail = String(employee.email);
    const employeeEmail = rawEmployeeEmail.replace(/\\@/g, "@").trim();
     
    console.log("[TRANSPORT_SERVICE] Step 8: Preparing email...");
      console.log("[TRANSPORT_SERVICE] Employee details:", {
      employeeId: getIdString(assignment.employeeId),
      email: rawEmployeeEmail,
      normalizedEmail: employeeEmail,
      name: employee.name,
    });

    console.log("[TRANSPORT_SERVICE] SMTP Config:", {
      host: env.smtp?.host,
      port: env.smtp?.port,
      user: env.smtp?.user,
      hasPass: Boolean(env.smtp?.pass),
      passLength: env.smtp?.pass?.length,
    });

    let emailError: string | undefined;
    let emailResult: any = null;
    
    // 🔥 CRITICAL: Email send karo pehle
    console.log("[TRANSPORT_SERVICE] 📧 SENDING EMAIL BEFORE STATUS UPDATE...");
    
    try {
      const otpLabel = otpPurpose === "END"
        ? `End ${input.tripType === "PICKUP" ? "Pickup" : "Drop"}`
        : input.tripType === "PICKUP" ? "Pickup" : "Start Drop";
      const emailSubject = `${otpLabel} Transport OTP [${record._id.toString()}]`;
      const emailText = `Your ${otpLabel.toLowerCase()} transport OTP is: ${otp}\n\nThis OTP expires in 2 hours.\n\nPlease do not share this OTP with anyone.`;
      
      console.log("[OTP_TRACE] Email send starting", {
        at: new Date().toISOString(),
        pid: process.pid,
        sourceFile: __filename,
        assignmentId: input.assignmentId,
        tripType: input.tripType,
        otpPurpose,
        validityHours: OTP_VALIDITY_MS / (60 * 60 * 1000),
        to: employeeEmail,
        subject: emailSubject,
      });

      emailResult = await sendEmail({
        to: employeeEmail,
        subject: emailSubject,
        text: emailText,
      });

      console.log("[TRANSPORT_SERVICE] ✅ Email sent successfully!");
      console.log("[TRANSPORT_SERVICE] Email result:", {
        messageId: emailResult.messageId,
        response: emailResult.response,
        accepted: emailResult.accepted,
        rejected: emailResult.rejected,
      });
      console.log("[OTP_TRACE] Email accepted by SMTP", {
        at: new Date().toISOString(),
        pid: process.pid,
        assignmentId: input.assignmentId,
        tripType: input.tripType,
        otpPurpose,
        subject: emailSubject,
        messageId: emailResult.messageId,
      });
      
    } catch (error) {
      emailError = error instanceof Error ? error.message : "Email delivery failed.";
      console.error("[TRANSPORT_SERVICE] ❌ Email failed!");
      console.error("[TRANSPORT_SERVICE] Email error details:", {
        error: emailError,
        stack: error instanceof Error ? error.stack : undefined,
        code: (error as any).code,
        command: (error as any).command,
        response: (error as any).response,
        responseCode: (error as any).responseCode,
        to: employeeEmail,
      });
      
      // 🔥 FIX: Agar email fail ho, toh OTP status MAT UPDATE KARO
      await TransportOtp.findByIdAndUpdate(record._id, { status: "CANCELLED" });
      if (input.tripType === "PICKUP") {
        assignment.pickupOtpStatus = "FAILED";
      } else {
        assignment.dropOtpStatus = "FAILED";
      }
      await assignment.save();
      throw new ApiError(500, `Email delivery failed: ${emailError}`, "EMAIL_FAILED");
    }

    // 🔥 FIX: Email send hone ke BAAD hi status update karo
    console.log("[TRANSPORT_SERVICE] Step 9: Updating assignment status (AFTER email success)...");
    if (otpPurpose === "END") {
      console.log("[TRANSPORT_SERVICE] End OTP generated; start OTP status unchanged");
    } else if (input.tripType === "PICKUP") {
      assignment.pickupOtpStatus = "GENERATED";
      console.log("[TRANSPORT_SERVICE] ✓ Pickup OTP status set to GENERATED");
    } else {
      assignment.dropOtpStatus = "GENERATED";
      console.log("[TRANSPORT_SERVICE] ✓ Drop OTP status set to GENERATED");
    }
    await assignment.save();
    console.log("[TRANSPORT_SERVICE] ✓ Assignment saved");

    console.log("[TRANSPORT_SERVICE] Step 10: Creating employee event...");
    await createEmployeeEvent(assignment, {
      eventType: "OTP_GENERATED",
      tripType: input.tripType,
      ip,
      createdBy: actor.id,
    });
    console.log("[TRANSPORT_SERVICE] ✓ Employee event created");

    console.log("[TRANSPORT_SERVICE] Step 11: Logging audit...");
    await logAudit({
      actor,
      action: "OTP_GENERATED",
      entity: "RosterAssignment",
      entityId: assignment._id.toString(),
      ip,
    });
    console.log("[TRANSPORT_SERVICE] ✓ Audit logged");

    console.log("[TRANSPORT_SERVICE] Step 12: Rebuilding daily transport record...");
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    console.log("[TRANSPORT_SERVICE] ✓ Daily transport record rebuilt");

    const result = {
      otpId: record._id.toString(),
      expiresAt: record.expiresAt,
      emailSent: true,
      emailResult,
    };

    console.log("[TRANSPORT_SERVICE] ========== generateOtp() SUCCESS ==========");
    console.log("[TRANSPORT_SERVICE] Result:", result);
    
    console.log("[TRANSPORT_SERVICE] OTP sent:", {
      employeeEmail,
      assignmentId: assignment._id.toString(),
    });

    return result;
    
  } catch (error) {
    console.error("[TRANSPORT_SERVICE] ========== generateOtp() ERROR ==========");
    console.error("[TRANSPORT_SERVICE] Error details:", {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      input,
    });
    throw error;
  }
};

export const generateOtp = (input: GenerateOtpInput, actor: AuthUser, ip?: string) => {
  const key = `${input.assignmentId}:${input.tripType}:${input.otpPurpose ?? "AUTO"}`;
  const pending = otpGenerationInFlight.get(key);
  if (pending) return pending;

  const generation = generateOtpOnce(input, actor, ip);
  otpGenerationInFlight.set(key, generation);
  return generation.finally(() => {
    if (otpGenerationInFlight.get(key) === generation) otpGenerationInFlight.delete(key);
  });
};

export const verifyOtp = async (input: VerifyOtpInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] verifyOtp() called:", {
    assignmentId: input.assignmentId,
    tripType: input.tripType,
    otpPurpose: input.otpPurpose,
    actorId: actor.id,
    ip,
  });

  const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
  assertRosterStatusImported(assignment);
  const otpPurpose = input.otpPurpose ?? (
    input.tripType === "PICKUP"
      ? assignment.pickupOtpStatus === "VERIFIED" ? "END" : "START"
      : assignment.dropOtpStatus === "VERIFIED" ? "END" : "START"
  );
  console.log("[TRANSPORT_SERVICE] Assignment found for verification");

  const otp = await TransportOtp.findOne({ assignmentId: assignment._id, tripType: input.tripType, otpPurpose, status: "ACTIVE" }).select("+otpHash");
  if (!otp) {
    console.error("[TRANSPORT_SERVICE] Active OTP not found");
    throw new ApiError(404, "Active OTP not found.", "OTP_NOT_FOUND");
  }

  console.log("[TRANSPORT_SERVICE] OTP found:", {
    otpId: otp._id.toString(),
    tripType: otp.tripType,
    otpPurpose: otp.otpPurpose,
    expiresAt: otp.expiresAt,
    attempts: otp.attempts,
    maxAttempts: otp.maxAttempts,
  });

  if (otp.expiresAt.getTime() <= Date.now()) {
    otp.status = "EXPIRED";
    await otp.save();
    throw new ApiError(400, "OTP has expired. Generate a new OTP.", "OTP_EXPIRED");
  }

  console.log("[TRANSPORT_SERVICE] Verifying OTP...");
  if (otp.otpHash !== hashOtp(input.otp)) {
    console.log("[TRANSPORT_SERVICE] ❌ Invalid OTP provided");
    otp.attempts += 1;
    if (otp.attempts >= otp.maxAttempts) {
      console.log("[TRANSPORT_SERVICE] OTP locked due to max attempts");
      otp.status = "LOCKED";
    }
    await otp.save();
    if (otp.status === "LOCKED" && otpPurpose !== "END") {
      if (input.tripType === "PICKUP") assignment.pickupOtpStatus = "FAILED";
      else assignment.dropOtpStatus = "FAILED";
      await assignment.save();
    }
    await createEmployeeEvent(assignment, { eventType: "OTP_FAILED", tripType: input.tripType, ip, createdBy: actor.id });
    throw new ApiError(400, "Invalid OTP.", "OTP_INVALID");
  }

  console.log("[TRANSPORT_SERVICE] ✅ OTP verified successfully");
  otp.status = "VERIFIED";
  otp.verifiedAt = new Date();
  await otp.save();

  const location: LocationCapture = input.location ? { ...input.location, timestamp: input.location.timestamp ?? new Date() } : { timestamp: new Date() };
  if (location.latitude !== undefined && location.longitude !== undefined) {
    location.address = location.address ?? await reverseGeocode(location.latitude, location.longitude);
  }

  if (input.tripType === "PICKUP" && otpPurpose === "START") {
    console.log("[TRANSPORT_SERVICE] Updating pickup status");
    assignment.pickupOtpStatus = "VERIFIED";
    assignment.pickupStatus = "COMPLETED";
    assignment.pickupTimestamp = new Date();
    assignment.pickupIp = ip;
    assignment.pickupLocationData = location;
    assignment.startPickupLocation = location;
  } else if (input.tripType === "PICKUP" && otpPurpose === "END") {
    assignment.endPickupLocation = location;
  } else if (input.tripType === "DROP" && otpPurpose === "START") {
    console.log("[TRANSPORT_SERVICE] Updating drop status");
    assignment.dropOtpStatus = "VERIFIED";
    assignment.dropStatus = "COMPLETED";
    assignment.dropTimestamp = new Date();
    assignment.dropIp = ip;
    assignment.dropLocationData = location;
    assignment.startDropLocation = location;
  } else {
    assignment.endDropLocation = location;
  }

  // Keep an approved reassignment transport-active through pickup, both end
  // OTPs, and drop. Its original roster status is still WO/leave.
  const reassignmentInProgress =
    assignment.transportStatus === "CAB_ARRANGED" &&
    (assignment.pickupOtpStatus !== "VERIFIED" || assignment.dropOtpStatus !== "VERIFIED");
  assignment.transportStatus = reassignmentInProgress
    ? "CAB_ARRANGED"
    : deriveCompletedTransportStatus(assignment.pickupOtpStatus, assignment.dropOtpStatus);
  await assignment.save();
  console.log("[TRANSPORT_SERVICE] Assignment updated:", {
    assignmentId: assignment._id.toString(),
    transportStatus: assignment.transportStatus,
    pickupOtpStatus: assignment.pickupOtpStatus,
    dropOtpStatus: assignment.dropOtpStatus,
  });

  await createEmployeeEvent(assignment, {
    eventType: "OTP_VERIFIED",
    tripType: input.tripType,
    details: { otpPurpose },
    location,
    ip,
    createdBy: actor.id,
  });
  await logAudit({ actor, action: "OTP_VERIFIED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
  await rebuildDailyTransportRecordForAssignment(assignment._id.toString());

  console.log("[TRANSPORT_SERVICE] verifyOtp() completed successfully");
  return assignment;
};

export const employeeCalledInformed = async (input: EmployeeInformedInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] employeeCalledInformed() called:", {
    assignmentId: input.assignmentId,
    actorId: actor.id,
    ip,
  });

  const assignment = await ensureDriverAssignment(input.assignmentId, actor.id);
  if (!requiresTransport(assignment.rosterStatus)) {
    throw new ApiError(400, "Called/informed action is only valid for Present roster rows.", "INVALID_ROSTER_STATUS");
  }

  console.log("[TRANSPORT_SERVICE] Marking employee as informed");
  assignment.calledInformed = true;
  assignment.calledInformedAt = new Date();
  assignment.calledInformedBy = actor.id as never;
  assignment.transportStatus = "L";
  assignment.exceptionReason = input.reason.trim();
  assignment.exceptionComment = input.comment?.trim() || undefined;
  assignment.pickupStatus = "SKIPPED";
  assignment.dropStatus = "NOT_REQUIRED";
  assignment.pickupOtpStatus = assignment.pickupOtpStatus === "VERIFIED" ? "VERIFIED" : "NOT_REQUIRED";
  assignment.dropOtpStatus = "NOT_REQUIRED";
  await assignment.save();

  await createEmployeeEvent(assignment, {
    eventType: "EMPLOYEE_INFORMED",
    details: { reason: assignment.exceptionReason, comment: assignment.exceptionComment },
    ip,
    createdBy: actor.id,
  });
  await logAudit({ actor, action: "EMPLOYEE_INFORMED", entity: "RosterAssignment", entityId: assignment._id.toString(), ip });
  await rebuildDailyTransportRecordForAssignment(assignment._id.toString());

  console.log("[TRANSPORT_SERVICE] employeeCalledInformed() completed");
  return assignment;
};

const ensureEmployeeOwnsAssignment = async (assignmentId: string, actor: AuthUser) => {
  console.log("[TRANSPORT_SERVICE] ensureEmployeeOwnsAssignment() called:", {
    assignmentId,
    actorId: actor.id,
    actorEmployeeId: actor.employeeId,
  });

  const assignment = await RosterAssignment.findById(assignmentId).populate("employeeId").populate("rosterId");
  const employee = assignment?.employeeId as any;
  if (!assignment || employee?.employeeId !== actor.employeeId) {
    console.error("[TRANSPORT_SERVICE] Assignment not owned by employee");
    throw new ApiError(404, "Roster assignment not found for this employee.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  await assertPublished(getIdString(assignment.rosterId));
  return assignment;
};

export const createTransportRequest = async (input: CreateTransportRequestInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] createTransportRequest() called:", {
    assignmentId: input.assignmentId,
    requestType: input.requestType,
    actorId: actor.id,
  });

  const assignment = await ensureEmployeeOwnsAssignment(input.assignmentId, actor);
  const rules = await getBusinessRules();
  const isPresentRoster = requiresTransport(assignment.rosterStatus);

  if (input.requestType === "PICKUP_DISCONTINUATION" && !isPresentRoster) {
    throw new ApiError(400, "Pickup discontinuation is only valid for present roster rows.", "INVALID_ROSTER_STATUS");
  }
  if (input.requestType === "CAB_REASSIGNMENT" && isPresentRoster) {
    throw new ApiError(400, "Cab reassignment is only valid for week off or leave rows.", "INVALID_ROSTER_STATUS");
  }

  const deadlineBase = input.requestType === "CAB_ARRANGEMENT" ? assignment.shiftStartDateTime : assignment.pickupDateTime;
  const deadlineHours =
    input.requestType === "CAB_ARRANGEMENT" ? rules.cabArrangementDeadlineHours : rules.pickupDiscontinuationDeadlineHours;
  if (Date.now() > deadlineBase.getTime() - deadlineHours * 60 * 60 * 1000) {
    throw new ApiError(400, "The request deadline has passed.", "REQUEST_DEADLINE_PASSED");
  }

  const request = await TransportRequest.create({
    requestType: input.requestType,
    status: "PENDING",
    employeeId: getIdString(assignment.employeeId),
    assignmentId: assignment._id,
    rosterId: assignment.rosterId,
    rosterDate: assignment.rosterDate,
    reason: input.reason.trim(),
    comment: input.comment?.trim(),
  });

  console.log("[TRANSPORT_SERVICE] Request scope created", {
    requestId: request._id.toString(),
    requestType: request.requestType,
    status: request.status,
    assignmentId: assignment._id.toString(),
    rosterId: getIdString(assignment.rosterId),
    rosterDate: assignment.rosterDate.toISOString(),
  });

  await logAudit({ actor, action: `${input.requestType}_REQUEST_CREATED`, entity: "TransportRequest", entityId: request._id.toString(), ip });
  console.log("[TRANSPORT_SERVICE] Transport request created:", request._id.toString());
  return request;
};

export const listTransportRequests = async (query: { status?: string; requestType?: string; requestTypes?: string; history?: "true" | "false"; search?: string; page: number; limit: number }) => {
  console.log("[TRANSPORT_SERVICE] listTransportRequests() called:", query);

  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.requestType) filter.requestType = query.requestType;
  if (query.requestTypes) {
    filter.requestType = { $in: query.requestTypes.split(",").filter(Boolean) };
  }
  if (query.history === "true") filter.status = { $ne: "PENDING" };
  if (query.search) {
    const escapedSearch = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matchingEmployees = await Employee.find({
      $or: [
        { name: { $regex: escapedSearch, $options: "i" } },
        { pseudoName: { $regex: escapedSearch, $options: "i" } },
        { employeeId: { $regex: escapedSearch, $options: "i" } },
      ],
    }).select("_id");
    filter.employeeId = { $in: matchingEmployees.map((employee) => employee._id) };
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    TransportRequest.find(filter).populate("employeeId").populate("assignmentId").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    TransportRequest.countDocuments(filter),
  ]);

  console.log("[TRANSPORT_SERVICE] Found requests:", items.length, "Total:", total);
  return { items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
};

export const reviewTransportRequest = async (id: string, input: ReviewTransportRequestInput, actor: AuthUser, ip?: string) => {
  console.log("[TRANSPORT_SERVICE] reviewTransportRequest() called:", {
    requestId: id,
    status: input.status,
    actorId: actor.id,
  });

  const request = await TransportRequest.findById(id);
  if (!request) throw new ApiError(404, "Transport request not found.", "TRANSPORT_REQUEST_NOT_FOUND");
  const oldValue = request.toObject();
  request.status = input.status;
  request.reviewedBy = actor.id as never;
  request.reviewedAt = new Date();
  request.reviewComment = input.reviewComment?.trim();
  await request.save();

  console.log("[TRANSPORT_SERVICE] Request scope reviewed", {
    requestId: request._id.toString(),
    requestType: request.requestType,
    status: request.status,
    assignmentId: request.assignmentId.toString(),
    rosterId: request.rosterId.toString(),
    rosterDate: request.rosterDate.toISOString(),
  });

  if (request.requestType === "PICKUP_DISCONTINUATION" && input.status === "APPROVED") {
    console.log("[TRANSPORT_SERVICE] Processing PICKUP_DISCONTINUATION approval");
    const assignment = await RosterAssignment.findById(request.assignmentId);
    if (assignment) {
      assignment.transportStatus = "L";
      assignment.exceptionReason = "Pickup discontinuation approved";
      assignment.exceptionComment = request.reviewComment;
      assignment.pickupStatus = "NOT_REQUIRED";
      assignment.dropStatus = "NOT_REQUIRED";
      assignment.pickupOtpStatus = "NOT_REQUIRED";
      assignment.dropOtpStatus = "NOT_REQUIRED";
      await assignment.save();
      await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    }
  } else if (request.requestType === "CAB_REASSIGNMENT" && input.status === "APPROVED") {
    console.log("[TRANSPORT_SERVICE] Processing CAB_REASSIGNMENT approval");
    const assignment = await RosterAssignment.findById(request.assignmentId);
    if (assignment) {
      assignment.transportStatus = "CAB_ARRANGED";
      assignment.exceptionReason = "Cab reassignment approved";
      assignment.exceptionComment = request.reviewComment;
      assignment.pickupStatus = "NOT_STARTED";
      assignment.dropStatus = "NOT_STARTED";
      assignment.pickupOtpStatus = "NOT_GENERATED";
      assignment.dropOtpStatus = "NOT_GENERATED";
      await assignment.save();
      await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    }
  }

  await logAudit({ 
    actor, 
    action: `${request.requestType}_REQUEST_${input.status}`, 
    entity: "TransportRequest", 
    entityId: request._id.toString(), 
    oldValue, 
    newValue: request.toObject(), 
    ip 
  });

  console.log("[TRANSPORT_SERVICE] Request reviewed:", request._id.toString());
  return request;
};
