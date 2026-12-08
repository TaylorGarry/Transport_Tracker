// import { Cab } from "../models/Cab";
// import { RosterAssignment } from "../models/RosterAssignment";
// import { Shift } from "../models/Shift";
// import { TripRecord } from "../models/TripRecord";
// import { TransportRequest } from "../models/TransportRequest";
// import { TransportRoute } from "../models/TransportRoute";
// import { User } from "../models/User";
// import { WeeklyRoster } from "../models/WeeklyRoster";
// import { ApiError } from "../utils/apiError";
// import type { AuthUser } from "../models/User";
// import type { CreateRosterInput, ListRostersQuery, UpdateRosterInput } from "../validators/rosterSchemas";
// import type {
//   BulkRosterAssignmentInput,
//   CreateRosterAssignmentInput,
//   ListRosterAssignmentsQuery,
//   UpdateRosterAssignmentInput,
// } from "../validators/rosterAssignmentSchemas";
// import { logAudit } from "./auditService";
// import { rebuildDailyTransportRecordForAssignment, rebuildDailyTransportRecordForGroup } from "./dailyTransportService";
// import { sendRosterEmails, sendRosterEmailForAssignment } from "./rosterEmailService";
// import { deriveInitialTransportState } from "./transportRules";
// import {
//   ensureTaskManagerEmployee,
//   ensureTaskManagerEmployees,
//   getTaskManagerEmployeeByIdentifiers,
//   getTaskManagerEmployeesByIds,
//   type TaskManagerEmployeeRecord,
// } from "./employeeService";
// import mongoose, { Types } from "mongoose";

// type SerializedEntity = Record<string, unknown> & { id?: string };
// type SerializedTransportRequest = {
//   id: string;
//   requestType: string;
//   status: string;
//   reason: string;
//   comment?: string;
//   reviewComment?: string;
//   reviewedAt?: Date;
//   reviewedBy?: string;
//   employeeId?: string;
//   rosterDate?: Date;
//   createdAt?: Date;
//   updatedAt?: Date;
// };

// const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

// const formatDateOnly = (value: Date): string => {
//   const year = value.getFullYear();
//   const month = String(value.getMonth() + 1).padStart(2, '0');
//   const day = String(value.getDate()).padStart(2, '0');
//   return `${year}-${month}-${day}`;
// };

// const toDateKey = (value: Date): string => formatDateOnly(new Date(value));

// const requestLookupKey = {
//   assignment: (assignmentId: string) => `assignment:${assignmentId}`,
//   employeeDate: (employeeId: string, rosterDate: Date | string) => `employee-date:${employeeId}|${toDateKey(new Date(rosterDate))}`,
//   employee: (employeeId: string) => `employee:${employeeId}`,
// } as const;

// const resolveTransportRequest = (
//   lookup: Map<string, SerializedTransportRequest> | undefined,
//   assignmentId: string,
//   employeeId?: string,
//   rosterDate?: Date | string,
// ) => {
//   if (!lookup) return undefined;
//   return lookup.get(requestLookupKey.assignment(assignmentId));
// };

// const getIdString = (value: unknown): string => {
//   if (isRecord(value) && "_id" in value) {
//     return String((value as { _id: { toString(): string } })._id);
//   }
//   return String(value);
// };

// const toObjectId = (value: unknown): Types.ObjectId => {
//   if (value instanceof Types.ObjectId) {
//     return value;
//   }
//   if (typeof value === "string") {
//     return new Types.ObjectId(value);
//   }
//   if (typeof value === "object" && value !== null && "_id" in value) {
//     return (value as { _id: Types.ObjectId })._id;
//   }
//   return new Types.ObjectId(String(value));
// };

// const serializeUser = (value: unknown): AuthUser | unknown => {
//   if (isRecord(value) && typeof value.toAuthUser === "function") {
//     return value.toAuthUser();
//   }
//   return value;
// };

// const serializeCab = (value: unknown): unknown => {
//   if (isRecord(value) && typeof value.toCab === "function") {
//     return value.toCab();
//   }
//   return value;
// };

// const serializeRoute = (value: unknown): unknown => {
//   if (isRecord(value) && typeof value.toTransportRoute === "function") {
//     return value.toTransportRoute();
//   }
//   return value;
// };

// const serializeShift = (value: unknown): unknown => {
//   if (isRecord(value) && typeof value.toShift === "function") {
//     return value.toShift();
//   }
//   return value;
// };

// const serializeRoster = (value: unknown): SerializedEntity => {
//   if (isRecord(value) && typeof value.toRoster === "function") {
//     return { ...value.toRoster(), createdBy: serializeUser(value.createdBy) };
//   }
//   return value as SerializedEntity;
// };

// const serializeAssignment = (
//   assignment: {
//   _id: { toString(): string };
//   rosterId: unknown;
//   rosterDate: Date;
//   employeeId?: unknown;
//   driverId?: unknown;
//   cabId?: unknown;
//   routeId?: unknown;
//   shiftId?: unknown;
//   pickupLocation: string;
//   shiftStartDateTime: Date;
//   shiftEndDateTime: Date;
//   pickupDateTime: Date;
//   dropLocation: string;
//   dropDateTime: Date;
//   startDropDateTime?: Date;
//   endDropDateTime?: Date;
//   rosterStatus?: string;
//   originalRosterStatus?: string;
//   rosterStatusImported?: boolean;
//   transportStatus?: string;
//   exceptionReason?: string;
//   exceptionComment?: string;
//   pickupStatus?: string;
//   dropStatus?: string;
//   pickupOtpStatus?: string;
//   dropOtpStatus?: string;
//   endPickupOtpStatus?: string;
//   endDropOtpStatus?: string;
//   calledInformed?: boolean;
//   calledInformedAt?: Date;
//   pickupTimestamp?: Date;
//   dropTimestamp?: Date;
//   ncnsTimestamp?: Date;
//   pickupLocationData?: unknown;
//   dropLocationData?: unknown;
//   startPickupLocation?: unknown;
//   endPickupLocation?: unknown;
//   startDropLocation?: unknown;
//   endDropLocation?: unknown;
//   transportInstructions?: string;
//   status: string;
//   createdAt?: Date;
//   updatedAt?: Date;
//   roster?: unknown;
// },
//   employeeLookup?: Map<string, TaskManagerEmployeeRecord>,
// ) => {
//   const employeeId = getIdString(assignment.employeeId);
//   const employee = employeeLookup?.get(employeeId) ?? {
//     id: employeeId,
//     _id: employeeId,
//     name: "Unknown employee",
//     accountType: "employee",
//     isActive: false,
//   };

//   return {
//   id: assignment._id.toString(),
//   rosterId: getIdString(assignment.rosterId),
//   rosterDate: assignment.rosterDate,
//   employeeId,
//   driverId: getIdString(assignment.driverId),
//   cabId: getIdString(assignment.cabId),
//   routeId: getIdString(assignment.routeId),
//   shiftId: getIdString(assignment.shiftId),
//   pickupLocation: assignment.pickupLocation,
//   shiftStartDateTime: assignment.shiftStartDateTime,
//   shiftEndDateTime: assignment.shiftEndDateTime,
//   pickupDateTime: assignment.pickupDateTime,
//   dropLocation: assignment.dropLocation,
//   dropDateTime: assignment.dropDateTime,
//   startDropDateTime: assignment.startDropDateTime,
//   endDropDateTime: assignment.endDropDateTime,
//   rosterStatus: assignment.rosterStatus ?? "P",
//   originalRosterStatus: assignment.originalRosterStatus,
//   rosterStatusImported: assignment.rosterStatusImported ?? false,
//   transportStatus: assignment.transportStatus ?? "PENDING",
//   exceptionReason: assignment.exceptionReason,
//   exceptionComment: assignment.exceptionComment,
//   pickupStatus: assignment.pickupStatus ?? "NOT_STARTED",
//   dropStatus: assignment.dropStatus ?? "NOT_STARTED",
//   pickupOtpStatus: assignment.pickupOtpStatus ?? "NOT_GENERATED",
//   dropOtpStatus: assignment.dropOtpStatus ?? "NOT_GENERATED",
//   endPickupOtpStatus: assignment.endPickupOtpStatus ?? "NOT_GENERATED",
//   endDropOtpStatus: assignment.endDropOtpStatus ?? "NOT_GENERATED",
//   endPickupLocation: assignment.endPickupLocation,
//   endDropLocation: assignment.endDropLocation,
//   calledInformed: assignment.calledInformed ?? false,
//   calledInformedAt: assignment.calledInformedAt,
//   pickupTimestamp: assignment.pickupTimestamp,
//   dropTimestamp: assignment.dropTimestamp,
//   ncnsTimestamp: assignment.ncnsTimestamp,
//   pickupLocationData: assignment.pickupLocationData,
//   dropLocationData: assignment.dropLocationData,
//   startPickupLocation: assignment.startPickupLocation,
//   startDropLocation: assignment.startDropLocation,
//   transportInstructions: assignment.transportInstructions,
//   status: assignment.status,
//   createdAt: assignment.createdAt,
//   updatedAt: assignment.updatedAt,
//   employee,
//   driver: serializeUser(assignment.driverId),
//   cab: serializeCab(assignment.cabId),
//   route: serializeRoute(assignment.routeId),
//   shift: serializeShift(assignment.shiftId),
//   roster: isRecord(assignment.roster) ? serializeRoster(assignment.roster) : assignment.roster,
//   };
// };

// const serializeAssignments = async (
//   assignments: Array<Parameters<typeof serializeAssignment>[0]>,
//   employeeLookup?: Map<string, TaskManagerEmployeeRecord>,
// ) => {
//   const lookup = employeeLookup ?? await getTaskManagerEmployeesByIds(
//     assignments.map((assignment) => getIdString(assignment.employeeId)),
//   );
//   return assignments.map((assignment) => serializeAssignment(assignment, lookup));
// };

// const populateRosterAssignments = () =>
//   RosterAssignment.find()
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId")
//     .sort({ rosterDate: 1, pickupDateTime: 1, createdAt: -1 });

// const normalizeOptional = (value?: string): string | undefined => {
//   const trimmed = value?.trim();
//   return trimmed ? trimmed : undefined;
// };

// const parseDateKey = (value: Date | string): string => {
//   const date = value instanceof Date ? value : new Date(value);
//   return formatDateOnly(date);
// };

// const mapDuplicateRosterError = (error: unknown): ApiError | null => {
//   if (typeof error !== "object" || error === null || (error as { code?: number }).code !== 11000) {
//     return null;
//   }
//   const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
//   if (keyValue.rosterId && keyValue.employeeId) {
//     return new ApiError(409, "This employee is already assigned in the roster.", "ROSTER_EMPLOYEE_ALREADY_ASSIGNED", keyValue);
//   }
//   return new ApiError(409, "Duplicate roster assignment value already exists.", "DUPLICATE_ROSTER_ASSIGNMENT_VALUE", keyValue);
// };

// const ensureRoster = async (rosterId: string) => {
//   const roster = await WeeklyRoster.findById(rosterId);
//   if (!roster) {
//     throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
//   }
//   return roster;
// };

// const ensureDraftRoster = async (rosterId: string) => {
//   const roster = await ensureRoster(rosterId);
//   if (roster.status !== "DRAFT") {
//     throw new ApiError(400, "Published rosters cannot be modified.", "ROSTER_PUBLISHED");
//   }
//   return roster;
// };

// const ensureDriver = async (driverId: string) => {
//   const driver = await User.findById(driverId);
//   if (!driver) {
//     throw new ApiError(404, "Driver not found.", "DRIVER_NOT_FOUND");
//   }
//   if (driver.role !== "DRIVER") {
//     throw new ApiError(400, "The selected user is not a driver.", "INVALID_ROLE");
//   }
//   if (!driver.isActive) {
//     throw new ApiError(400, "Inactive drivers cannot be assigned.", "DRIVER_INACTIVE");
//   }
//   return driver;
// };

// const ensureCab = async (cabId: string) => {
//   const cab = await Cab.findById(cabId);
//   if (!cab) {
//     throw new ApiError(404, "Cab not found.", "CAB_NOT_FOUND");
//   }
//   if (!cab.isActive) {
//     throw new ApiError(400, "Inactive cabs cannot be assigned.", "CAB_INACTIVE");
//   }
//   return cab;
// };

// const ensureRoute = async (routeId: string) => {
//   const route = await TransportRoute.findById(routeId);
//   if (!route) {
//     throw new ApiError(404, "Route not found.", "ROUTE_NOT_FOUND");
//   }
//   if (!route.isActive) {
//     throw new ApiError(400, "Inactive routes cannot be assigned.", "ROUTE_INACTIVE");
//   }
//   return route;
// };

// const ensureShift = async (shiftId: string) => {
//   const shift = await Shift.findById(shiftId);
//   if (!shift) {
//     throw new ApiError(404, "Shift not found.", "SHIFT_NOT_FOUND");
//   }
//   if (!shift.isActive) {
//     throw new ApiError(400, "Inactive shifts cannot be assigned.", "SHIFT_INACTIVE");
//   }
//   return shift;
// };

// const getBulkAssignmentRows = (input: BulkRosterAssignmentInput) => {
//   if (input.employeeAssignments?.length) {
//     return input.employeeAssignments.map((assignment) => ({
//       employeeId: assignment.employeeId,
//       pickupLocation: assignment.pickupLocation.trim(),
//       pickupTime: assignment.pickupTime.trim(),
//       startDropTime: assignment.startDropTime.trim(),
//       endDropTime: assignment.endDropTime.trim(),
//     }));
//   }

//   return (input.employeeIds ?? []).map((employeeId) => ({
//     employeeId,
//     pickupLocation: input.pickupLocation?.trim() ?? "",
//     pickupTime: "",
//     startDropTime: "",
//     endDropTime: "",
//   }));
// };

// // FIXED: Get bulk roster dates with proper timezone handling
// const getBulkRosterDates = (input: BulkRosterAssignmentInput): Date[] => {
//   console.log('===== getBulkRosterDates START =====');
//   console.log('Input rosterDates:', input.rosterDates);
//   console.log('Input rosterDate:', input.rosterDate);

//   const dates = input.rosterDates?.length ? input.rosterDates : input.rosterDate ? [input.rosterDate] : [];
//   console.log('Raw dates array:', dates);

//   if (dates.length === 0) {
//     throw new ApiError(400, "At least one roster date is required.", "ROSTER_DATE_REQUIRED");
//   }

//   // Normalize dates and deduplicate
//   const uniqueDateKeys = new Set<string>();
//   const normalizedDates: Date[] = [];

//   for (const date of dates) {
//     // Convert to Date if string
//     const dateObj = date instanceof Date ? date : new Date(date);
//     console.log(`Processing date: ${date}, as Date: ${dateObj.toISOString()}`);

//     // Roster dates are calendar dates. Keep the UTC date produced by the API
//     // schema instead of letting the server timezone shift it to the prior day.
//     const normalized = toRosterRangeDate(dateObj);
//     const key = normalized.toISOString().slice(0, 10);
//     console.log(`Normalized: ${normalized.toISOString()}, key: ${key}`);

//     if (!uniqueDateKeys.has(key)) {
//       uniqueDateKeys.add(key);
//       normalizedDates.push(normalized);
//     }
//   }

//   const sortedDates = normalizedDates.sort((a, b) => a.getTime() - b.getTime());
//   console.log('Final sorted dates:', sortedDates.map(d => d.toISOString()));
//   console.log('===== getBulkRosterDates END =====');

//   return sortedDates;
// };

// // FIXED: Combine date with time using proper timezone handling
// const combineDateWithTime = (date: Date, timeSource: Date, dayOffset = 0): Date => {
//   console.log(`Combining date: ${date.toISOString()} with time from: ${timeSource.toISOString()}`);
//   const combined = new Date(date);
//   combined.setHours(timeSource.getHours(), timeSource.getMinutes(), timeSource.getSeconds(), timeSource.getMilliseconds());
//   if (dayOffset) combined.setDate(combined.getDate() + dayOffset);
//   console.log(`Combined result: ${combined.toISOString()}`);
//   return combined;
// };

// const combineDateWithIstTime = (date: Date, time: string, dayOffset = 0): Date => {
//   const [year, month, day] = date.toISOString().slice(0, 10).split("-").map(Number);
//   const [hours, minutes] = time.split(":").map(Number);
//   return new Date(Date.UTC(year, month - 1, day + dayOffset, hours, minutes) - 330 * 60_000);
// };

// // Roster service dates keep after-midnight shifts (12:00 AM–2:59 AM) with the prior workday.
// const usesNextCalendarDayForEarlyMorningShift = (shiftStartTime: string): number => {
//   const [hour] = shiftStartTime.split(":").map(Number);
//   return Number.isFinite(hour) && hour < 3 ? 1 : 0;
// };

// const getDailyTransportGroup = (assignment: {
//   rosterId: unknown;
//   rosterDate: Date;
//   shiftId: unknown;
//   driverId: unknown;
//   cabId: unknown;
//   routeId: unknown;
// }) => ({
//   rosterId: toObjectId(assignment.rosterId),
//   rosterDate: assignment.rosterDate,
//   shiftId: toObjectId(assignment.shiftId),
//   driverId: toObjectId(assignment.driverId),
//   cabId: toObjectId(assignment.cabId),
//   routeId: toObjectId(assignment.routeId),
// });

// // FIXED: Normalize date to start of day in local timezone
// const toRosterRangeDate = (value: Date | string): Date => {
//   // Roster dates are calendar dates, not instants. The API validator can turn
//   // YYYY-MM-DD into a UTC-midnight Date, so use UTC components to avoid moving
//   // that date to the previous day in timezones west of UTC.
//   const date = value instanceof Date ? value : new Date(value);
//   if (isNaN(date.getTime())) {
//     throw new ApiError(400, "Invalid date provided.", "INVALID_DATE");
//   }
//   return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
// };

// const getWeekRange = (value: Date) => {
//   const date = toRosterRangeDate(value);
//   const weekStart = new Date(date);
//   const dayOffset = (weekStart.getUTCDay() + 6) % 7;
//   weekStart.setUTCDate(weekStart.getUTCDate() - dayOffset);
//   const weekEnd = new Date(weekStart);
//   weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
//   return { weekStart, weekEnd };
// };

// // FIXED: Ensure roster date falls within the week
// const ensureRosterDateWithinWeek = (roster: { weekStartDate: Date; weekEndDate: Date }, rosterDate: Date) => {
//   console.log('===== ensureRosterDateWithinWeek START =====');

//   // Normalize all dates to start of day for comparison
//   const date = toRosterRangeDate(rosterDate);
//   const start = toRosterRangeDate(roster.weekStartDate);
//   const end = toRosterRangeDate(roster.weekEndDate);

//   console.log(`Roster date to validate: ${date.toISOString().slice(0, 10)} (${date.getTime()})`);
//   console.log(`Week start: ${start.toISOString().slice(0, 10)} (${start.getTime()})`);
//   console.log(`Week end: ${end.toISOString().slice(0, 10)} (${end.getTime()})`);

//   // Check if date is within range
//   const isWithinRange = date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
//   console.log(`Is within range? ${isWithinRange}`);

//   if (!isWithinRange) {
//     console.log(`ERROR: Date ${date.toISOString().slice(0, 10)} is outside week range ${start.toISOString().slice(0, 10)} - ${end.toISOString().slice(0, 10)}`);
//     throw new ApiError(
//       400, 
//       `Roster date ${date.toISOString().slice(0, 10)} must fall within the selected roster week (${start.toISOString().slice(0, 10)} - ${end.toISOString().slice(0, 10)}).`, 
//       "INVALID_ROSTER_DATE"
//     );
//   }

//   console.log('===== ensureRosterDateWithinWeek END =====');
// };

// const buildRosterFilter = (query: ListRostersQuery): Record<string, unknown> => {
//   const filter: Record<string, unknown> = {};
//   if (query.status) {
//     filter.status = query.status;
//   }
//   if (query.rosterDate) {
//     const dateKey = parseDateKey(query.rosterDate);
//     filter.$expr = {
//       $and: [
//         { $lte: [{ $dateToString: { format: "%Y-%m-%d", date: "$weekStartDate" } }, dateKey] },
//         { $gte: [{ $dateToString: { format: "%Y-%m-%d", date: "$weekEndDate" } }, dateKey] },
//       ],
//     };
//   }
//   return filter;
// };

// // ========== EXPORTED FUNCTIONS ==========

// export const listRosters = async (query: ListRostersQuery) => {
//   const filter = buildRosterFilter(query);
//   const skip = (query.page - 1) * query.limit;
//   const [items, total] = await Promise.all([
//     WeeklyRoster.find(filter).populate("createdBy").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
//     WeeklyRoster.countDocuments(filter),
//   ]);

//   const rosterIds = items.map((roster) => roster._id.toString());
//   const assignments = rosterIds.length
//     ? await RosterAssignment.find({ rosterId: { $in: rosterIds } })
//         .populate("driverId")
//         .populate("cabId")
//         .populate("routeId")
//         .populate("shiftId")
//         .sort({ pickupDateTime: 1 })
//     : [];

//   const serializedAssignments = await serializeAssignments(assignments as any[]);
//   const assignmentsByRoster = new Map<string, unknown[]>();
//   assignments.forEach((assignment, index) => {
//     const rosterId = getIdString(assignment.rosterId);
//     const list = assignmentsByRoster.get(rosterId) ?? [];
//     list.push(serializedAssignments[index]);
//     assignmentsByRoster.set(rosterId, list);
//   });

//   return {
//     items: items.map((roster) => {
//       const serialized = serializeRoster(roster);
//       return {
//         ...serialized,
//         assignments: assignmentsByRoster.get(roster._id.toString()) ?? [],
//       };
//     }),
//     pagination: {
//       page: query.page,
//       limit: query.limit,
//       total,
//       pages: Math.ceil(total / query.limit),
//     },
//   };
// };

// export const getRosterById = async (id: string) => {
//   const roster = await WeeklyRoster.findById(id).populate("createdBy");
//   if (!roster) {
//     throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
//   }
//   const assignments = await RosterAssignment.find({ rosterId: roster._id })
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .sort({ pickupDateTime: 1 });
//   return {
//     roster: {
//       ...serializeRoster(roster),
//       assignments: await serializeAssignments(assignments as any[]),
//     },
//   };
// };

// export const createRoster = async (input: CreateRosterInput, createdBy: string) => {
//   const weekStartDate = toRosterRangeDate(input.weekStartDate);
//   const weekEndDate = toRosterRangeDate(input.weekEndDate);
//   if (weekEndDate.getTime() < weekStartDate.getTime()) {
//     throw new ApiError(400, "Week end date must be on or after the start date.", "INVALID_ROSTER_WEEK");
//   }

//   const existingRoster = await WeeklyRoster.findOne({ weekStartDate, weekEndDate }).populate("createdBy");
//   if (existingRoster) {
//     return serializeRoster(existingRoster);
//   }

//   const roster = await WeeklyRoster.create({
//     weekStartDate,
//     weekEndDate,
//     status: "DRAFT",
//     createdBy,
//   });
//   return serializeRoster(roster);
// };

// export const deleteRoster = async (id: string, actor?: AuthUser, ip?: string) => {
//   const roster = await ensureRoster(id);
//   const assignments = await RosterAssignment.find({ rosterId: id })
//     .select("_id rosterId rosterDate shiftId driverId cabId routeId");

//   const affectedGroups = new Map<string, Parameters<typeof rebuildDailyTransportRecordForGroup>[0]>();

//   assignments.forEach((assignment) => {
//     const group: Parameters<typeof rebuildDailyTransportRecordForGroup>[0] = {
//       rosterId: assignment.rosterId,
//       rosterDate: assignment.rosterDate,
//       shiftId: assignment.shiftId,
//       driverId: assignment.driverId,
//       cabId: assignment.cabId,
//       routeId: assignment.routeId,
//     };
//     const key = [
//       getIdString(group.rosterId),
//       parseDateKey(group.rosterDate),
//       getIdString(group.shiftId),
//       getIdString(group.driverId),
//       getIdString(group.cabId),
//       getIdString(group.routeId),
//     ].join("|");
//     affectedGroups.set(key, group);
//   });

//   const session = await mongoose.startSession();
//   try {
//     await session.withTransaction(async () => {
//       await RosterAssignment.deleteMany({ rosterId: id }, { session });
//       await WeeklyRoster.deleteOne({ _id: id }, { session });
//     });
//   } finally {
//     await session.endSession();
//   }

//   await Promise.all(Array.from(affectedGroups.values()).map((group) => rebuildDailyTransportRecordForGroup(group)));
//   await logAudit({ actor, action: "ROSTER_DELETED", entity: "WeeklyRoster", entityId: roster._id.toString(), oldValue: roster.toObject(), ip });
// };

// export const updateRoster = async (id: string, input: UpdateRosterInput) => {
//   const roster = await ensureDraftRoster(id);
//   if (input.weekStartDate !== undefined) roster.weekStartDate = toRosterRangeDate(input.weekStartDate);
//   if (input.weekEndDate !== undefined) roster.weekEndDate = toRosterRangeDate(input.weekEndDate);
//   if (input.status !== undefined) roster.status = input.status;
//   if (roster.weekEndDate.getTime() < roster.weekStartDate.getTime()) {
//     throw new ApiError(400, "Week end date must be on or after the start date.", "INVALID_ROSTER_WEEK");
//   }
//   await roster.save();
//   return serializeRoster(roster);
// };

// const validateRosterAssignmentsForPublish = async (rosterId: string) => {
//   const roster = await ensureRoster(rosterId);
//   const assignments = await RosterAssignment.find({ rosterId }).populate("cabId").populate("shiftId");
//   if (assignments.length === 0) {
//     throw new ApiError(400, "Roster must have at least one assignment before publishing.", "ROSTER_EMPTY");
//   }

//   for (const assignment of assignments) {
//     if (assignment.status !== "ASSIGNED") {
//       continue;
//     }
//     await ensureTaskManagerEmployee(getIdString(assignment.employeeId));
//     await ensureDriver(getIdString(assignment.driverId));
//     await ensureCab(getIdString(assignment.cabId));
//     await ensureRoute(getIdString(assignment.routeId));
//     await ensureShift(getIdString(assignment.shiftId));
//     ensureRosterDateWithinWeek(roster as any, assignment.rosterDate);
//     if (assignment.dropDateTime.getTime() <= assignment.pickupDateTime.getTime()) {
//       throw new ApiError(400, "Drop datetime must be after pickup datetime.", "INVALID_DROP_DATETIME");
//     }
//     if (assignment.shiftEndDateTime.getTime() <= assignment.shiftStartDateTime.getTime()) {
//       throw new ApiError(400, "Shift end datetime must be after shift start datetime.", "INVALID_SHIFT_DATETIME");
//     }
//   }
// };

// export const publishRoster = async (id: string, actor?: AuthUser, ip?: string) => {
//   const roster = await ensureRoster(id);
//   if (roster.status === "PUBLISHED") {
//     return serializeRoster(roster);
//   }
//   await validateRosterAssignmentsForPublish(id);
//   roster.status = "PUBLISHED";
//   await roster.save();
//   const assignments = await RosterAssignment.find({ rosterId: id, status: "ASSIGNED" });
//   await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
//   await logAudit({ actor, action: "ROSTER_PUBLISHED", entity: "WeeklyRoster", entityId: roster._id.toString(), ip });
//   await sendRosterEmails(id, "ROSTER_PUBLISHED");
//   return serializeRoster(roster);
// };

// // ========== ROSTER ASSIGNMENT FUNCTIONS ==========

// export const listRosterAssignments = async (query: ListRosterAssignmentsQuery) => {
//   const rosterFilter: Record<string, unknown> = {};
//   if (query.rosterId) rosterFilter.rosterId = query.rosterId;
//   if (query.rosterDate) {
//     rosterFilter.rosterDate = toRosterRangeDate(query.rosterDate);
//   }
//   if (query.status) {
//     rosterFilter.status = query.status;
//   }
//   if (query.driverId) rosterFilter.driverId = query.driverId;
//   if (query.cabId) rosterFilter.cabId = query.cabId;
//   if (query.routeId) rosterFilter.routeId = query.routeId;
//   if (query.shiftId) rosterFilter.shiftId = query.shiftId;

//   const normalizedSearch = query.search?.trim().toLowerCase();
//   const skip = (query.page - 1) * query.limit;
//   const [items, total] = normalizedSearch
//     ? await Promise.all([
//         RosterAssignment.find(rosterFilter)
//           .populate("driverId")
//           .populate("cabId")
//           .populate("routeId")
//           .populate("shiftId")
//           .populate("rosterId")
//           .sort({ rosterDate: 1, pickupDateTime: 1 }),
//         RosterAssignment.countDocuments(rosterFilter),
//       ])
//     : await Promise.all([
//         RosterAssignment.find(rosterFilter)
//           .populate("driverId")
//           .populate("cabId")
//           .populate("routeId")
//           .populate("shiftId")
//           .populate("rosterId")
//           .sort({ rosterDate: 1, pickupDateTime: 1 })
//           .skip(skip)
//           .limit(query.limit),
//         RosterAssignment.countDocuments(rosterFilter),
//       ]);

//   const employeeLookup = await getTaskManagerEmployeesByIds(
//     items.map((assignment) => getIdString(assignment.employeeId)),
//   );
//   const filteredItems = normalizedSearch
//     ? items.filter((assignment) => {
//         const employee = employeeLookup.get(getIdString(assignment.employeeId));
//         const driver = serializeUser((assignment as any).driverId) as { name?: string; email?: string; vehicleNumber?: string } | undefined;
//         const cab = serializeCab((assignment as any).cabId) as { cabNumber?: string; registrationNumber?: string } | undefined;
//         const route = serializeRoute((assignment as any).routeId) as { routeName?: string; routeCode?: string } | undefined;
//         const shift = serializeShift((assignment as any).shiftId) as { shiftName?: string; shiftCode?: string } | undefined;
//         return (
//           employee?.name.toLowerCase().includes(normalizedSearch) ||
//           employee?.empId?.toLowerCase().includes(normalizedSearch) ||
//           employee?.username?.toLowerCase().includes(normalizedSearch) ||
//           employee?.pseudoName?.toLowerCase().includes(normalizedSearch) ||
//           driver?.name?.toLowerCase().includes(normalizedSearch) ||
//           driver?.email?.toLowerCase().includes(normalizedSearch) ||
//           driver?.vehicleNumber?.toLowerCase().includes(normalizedSearch) ||
//           cab?.cabNumber?.toLowerCase().includes(normalizedSearch) ||
//           cab?.registrationNumber?.toLowerCase().includes(normalizedSearch) ||
//           route?.routeName?.toLowerCase().includes(normalizedSearch) ||
//           route?.routeCode?.toLowerCase().includes(normalizedSearch) ||
//           shift?.shiftName?.toLowerCase().includes(normalizedSearch) ||
//           shift?.shiftCode?.toLowerCase().includes(normalizedSearch)
//         );
//       })
//     : items;

//   const filteredTotal = normalizedSearch ? filteredItems.length : total;
//   const paginatedItems = normalizedSearch ? filteredItems.slice(skip, skip + query.limit) : filteredItems;

//   return {
//     items: paginatedItems.map((assignment) => serializeAssignment(assignment as any, employeeLookup)),
//     pagination: {
//       page: query.page,
//       limit: query.limit,
//       total: filteredTotal,
//       pages: Math.ceil(filteredTotal / query.limit),
//     },
//   };
// };

// export const createRosterAssignment = async (input: CreateRosterAssignmentInput) => {
//   const roster = await ensureRoster(input.rosterId);
//   ensureRosterDateWithinWeek(roster as any, input.rosterDate);
//   const employee = await ensureTaskManagerEmployee(input.employeeId);
//   await ensureDriver(input.driverId);
//   await ensureCab(input.cabId);
//   await ensureRoute(input.routeId);
//   await ensureShift(input.shiftId);
//   const initialState = deriveInitialTransportState(input.rosterStatus);

//   try {
//     const assignment = await RosterAssignment.create({
//       rosterId: input.rosterId,
//       rosterDate: toRosterRangeDate(input.rosterDate),
//       employeeId: input.employeeId,
//       driverId: input.driverId,
//       cabId: input.cabId,
//       routeId: input.routeId,
//       shiftId: input.shiftId,
//       pickupLocation: input.pickupLocation.trim(),
//       shiftStartDateTime: input.shiftStartDateTime ?? input.pickupDateTime,
//       shiftEndDateTime: input.shiftEndDateTime ?? input.dropDateTime,
//       pickupDateTime: input.pickupDateTime,
//       dropLocation: input.dropLocation.trim(),
//       dropDateTime: input.dropDateTime,
//       startDropDateTime: input.startDropDateTime,
//       endDropDateTime: input.endDropDateTime,
//       rosterStatus: input.rosterStatus,
//       originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
//       ...initialState,
//       transportInstructions: normalizeOptional(input.transportInstructions),
//       status: input.status,
//     });
//     const populated = await RosterAssignment.findById(assignment._id)
//       .populate("driverId")
//       .populate("cabId")
//       .populate("routeId")
//       .populate("shiftId")
//       .populate("rosterId");
//     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     if (roster.status === "PUBLISHED") {
//       await sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED");
//     }
//     return serializeAssignment(populated as any, new Map([[employee.id, employee]]));
//   } catch (error) {
//     const mappedError = mapDuplicateRosterError(error);
//     if (mappedError) throw mappedError;
//     throw error;
//   }
// };

// // FIXED: Create bulk roster assignments with proper date handling
// export const createBulkRosterAssignments = async (input: BulkRosterAssignmentInput) => {
//   console.log('===== createBulkRosterAssignments START =====');
//   console.log('Input received:', JSON.stringify(input, (key, value) => {
//     if (value instanceof Date) return value.toISOString();
//     return value;
//   }, 2));

//   const roster = await ensureRoster(input.rosterId);
//   console.log(`Roster found: ${roster._id}, week: ${roster.weekStartDate.toISOString()} - ${roster.weekEndDate.toISOString()}`);

//   const rosterDates = getBulkRosterDates(input);
//   console.log(`Processing ${rosterDates.length} roster dates`);

//   // Validate each date against the roster week
//   for (const rosterDate of rosterDates) {
//     console.log(`Validating date: ${rosterDate.toISOString()}`);
//     ensureRosterDateWithinWeek(roster as any, rosterDate);
//   }

//   const assignmentRows = getBulkAssignmentRows(input);
//   const employeeIds = assignmentRows.map((assignment) => assignment.employeeId);
//   const uniqueEmployeeIds = Array.from(new Set(employeeIds));
//   if (uniqueEmployeeIds.length !== employeeIds.length) {
//     throw new ApiError(400, "Duplicate employees were selected.", "DUPLICATE_SELECTED_EMPLOYEES");
//   }

//   const employeeLookup = await ensureTaskManagerEmployees(uniqueEmployeeIds);
//   await ensureDriver(input.driverId);
//   await ensureCab(input.cabId);
//   await ensureRoute(input.routeId);
//   const shift = await ensureShift(input.shiftId);
//   const serviceDateOffset = usesNextCalendarDayForEarlyMorningShift(shift.startTime);

//   const existingAssignments = await RosterAssignment.find({
//     rosterId: input.rosterId,
//     rosterDate: { $in: rosterDates },
//     employeeId: { $in: uniqueEmployeeIds },
//   });
//   if (existingAssignments.length > 0) {
//     const employeeLabels = existingAssignments
//       .map((assignment) => {
//         const rosterDate = assignment.rosterDate.toISOString().slice(0, 10);
//         const employee = employeeLookup.get(getIdString(assignment.employeeId));
//         return `${employee?.empId ?? employee?.username ?? getIdString(assignment.employeeId)} (${rosterDate})`;
//       })
//       .join(", ");
//     throw new ApiError(409, "One or more employees already have an assignment for this roster date.", "ROSTER_EMPLOYEE_ALREADY_ASSIGNED", {
//       employees: employeeLabels,
//     });
//   }

//   const initialState = deriveInitialTransportState(input.rosterStatus);
//   const documents = rosterDates.flatMap((rosterDate) => {
//     const basePickupDateTime = combineDateWithTime(rosterDate, input.pickupDateTime, serviceDateOffset);
//     const sameDayDropDateTime = combineDateWithTime(rosterDate, input.dropDateTime, serviceDateOffset);
//     const dropDateTime = sameDayDropDateTime.getTime() <= basePickupDateTime.getTime()
//       ? combineDateWithTime(rosterDate, input.dropDateTime, serviceDateOffset + 1)
//       : sameDayDropDateTime;

//     return assignmentRows.map((assignmentRow) => {
//       const sameDayStartDropDateTime = assignmentRow.startDropTime
//         ? combineDateWithIstTime(rosterDate, assignmentRow.startDropTime, serviceDateOffset)
//         : input.startDropDateTime
//           ? combineDateWithTime(rosterDate, input.startDropDateTime, serviceDateOffset)
//           : undefined;
//       const startDropDateTime = sameDayStartDropDateTime && sameDayStartDropDateTime.getTime() <= dropDateTime.getTime()
//         ? assignmentRow.startDropTime
//           ? combineDateWithIstTime(rosterDate, assignmentRow.startDropTime, serviceDateOffset + 1)
//           : combineDateWithTime(rosterDate, input.startDropDateTime!, serviceDateOffset + 1)
//         : sameDayStartDropDateTime;
//       const sameDayEndDropDateTime = assignmentRow.endDropTime
//         ? combineDateWithIstTime(rosterDate, assignmentRow.endDropTime, serviceDateOffset)
//         : input.endDropDateTime
//           ? combineDateWithTime(rosterDate, input.endDropDateTime, serviceDateOffset)
//           : undefined;
//       const endDropDateTime = sameDayEndDropDateTime && startDropDateTime && sameDayEndDropDateTime.getTime() <= startDropDateTime.getTime()
//         ? assignmentRow.endDropTime
//           ? combineDateWithIstTime(rosterDate, assignmentRow.endDropTime, serviceDateOffset + 1)
//           : combineDateWithTime(rosterDate, input.endDropDateTime!, serviceDateOffset + 1)
//         : sameDayEndDropDateTime;

//       return {
//       rosterId: input.rosterId,
//       rosterDate,
//       employeeId: assignmentRow.employeeId,
//       driverId: input.driverId,
//       cabId: input.cabId,
//       routeId: input.routeId,
//       shiftId: input.shiftId,
//       pickupLocation: assignmentRow.pickupLocation,
//       shiftStartDateTime: input.shiftStartDateTime ? combineDateWithTime(rosterDate, input.shiftStartDateTime, serviceDateOffset) : (assignmentRow.pickupTime ? combineDateWithIstTime(rosterDate, assignmentRow.pickupTime, serviceDateOffset) : basePickupDateTime),
//       shiftEndDateTime: input.shiftEndDateTime ? combineDateWithTime(rosterDate, input.shiftEndDateTime, serviceDateOffset + Number(dropDateTime.getTime() > sameDayDropDateTime.getTime())) : dropDateTime,
//       pickupDateTime: assignmentRow.pickupTime ? combineDateWithIstTime(rosterDate, assignmentRow.pickupTime, serviceDateOffset) : basePickupDateTime,
//       dropLocation: input.dropLocation.trim(),
//       dropDateTime,
//       startDropDateTime,
//       endDropDateTime,
//       rosterStatus: input.rosterStatus,
//       originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
//       ...initialState,
//       transportInstructions: normalizeOptional(input.transportInstructions),
//       status: input.status,
//       };
//     });
//   });

//   console.log(`Creating ${documents.length} assignment documents`);
//   const created = await RosterAssignment.insertMany(documents, { ordered: true });

//   await Promise.all(created.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
//   if (roster.status === "PUBLISHED") {
//     await Promise.all(created.map((assignment) => sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED")));
//   }
//   const populated = await RosterAssignment.find({ _id: { $in: created.map((assignment) => assignment._id) } })
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId")
//     .sort({ pickupDateTime: 1 });

//   console.log(`Successfully created ${populated.length} assignments`);
//   console.log('===== createBulkRosterAssignments END =====');

//   return {
//     rosterAssignments: await serializeAssignments(populated as any[], employeeLookup),
//     assignmentCount: populated.length,
//   };
// };

// export const updateRosterAssignment = async (id: string, input: UpdateRosterAssignmentInput) => {
//   const assignment = await RosterAssignment.findById(id);
//   if (!assignment) {
//     throw new ApiError(404, "Roster assignment not found.", "ROSTER_ASSIGNMENT_NOT_FOUND");
//   }
//   const roster = await ensureRoster(String(assignment.rosterId));

//   const nextRosterDate = toRosterRangeDate(input.rosterDate ?? assignment.rosterDate);
//   const nextEmployeeId = input.employeeId ?? assignment.employeeId.toString();
//   const nextDriverId = input.driverId ?? assignment.driverId.toString();
//   const nextCabId = input.cabId ?? assignment.cabId.toString();
//   const nextRouteId = input.routeId ?? assignment.routeId.toString();
//   const nextShiftId = input.shiftId ?? assignment.shiftId.toString();
//   const oldValue = assignment.toObject();

//   // Get the old group with converted ObjectIds
//   const oldGroup = {
//     rosterId: toObjectId(assignment.rosterId),
//     rosterDate: assignment.rosterDate,
//     shiftId: toObjectId(assignment.shiftId),
//     driverId: toObjectId(assignment.driverId),
//     cabId: toObjectId(assignment.cabId),
//     routeId: toObjectId(assignment.routeId),
//   };

//   ensureRosterDateWithinWeek(roster as any, nextRosterDate);
//   const employeeLookup = input.employeeId !== undefined && nextEmployeeId !== getIdString(assignment.employeeId)
//     ? await ensureTaskManagerEmployees([nextEmployeeId])
//     : await getTaskManagerEmployeesByIds([nextEmployeeId]);
//   await ensureDriver(nextDriverId);
//   await ensureCab(nextCabId);
//   await ensureRoute(nextRouteId);
//   await ensureShift(nextShiftId);

//   if (input.rosterDate !== undefined) assignment.rosterDate = nextRosterDate;
//   if (input.employeeId !== undefined) assignment.employeeId = nextEmployeeId as never;
//   if (input.driverId !== undefined) assignment.driverId = nextDriverId as never;
//   if (input.cabId !== undefined) assignment.cabId = nextCabId as never;
//   if (input.routeId !== undefined) assignment.routeId = nextRouteId as never;
//   if (input.shiftId !== undefined) assignment.shiftId = nextShiftId as never;
//   if (input.pickupLocation !== undefined) assignment.pickupLocation = input.pickupLocation.trim();
//   if (input.shiftStartDateTime !== undefined) assignment.shiftStartDateTime = input.shiftStartDateTime;
//   if (input.shiftEndDateTime !== undefined) assignment.shiftEndDateTime = input.shiftEndDateTime;
//   if (input.pickupDateTime !== undefined) assignment.pickupDateTime = input.pickupDateTime;
//   if (input.dropLocation !== undefined) assignment.dropLocation = input.dropLocation.trim();
//   if (input.dropDateTime !== undefined) assignment.dropDateTime = input.dropDateTime;
//   if (input.startDropDateTime !== undefined) assignment.startDropDateTime = input.startDropDateTime;
//   if (input.endDropDateTime !== undefined) assignment.endDropDateTime = input.endDropDateTime;
//   if (input.rosterStatus !== undefined && input.rosterStatus !== assignment.rosterStatus) {
//     assignment.rosterStatus = input.rosterStatus;
//     Object.assign(assignment, deriveInitialTransportState(input.rosterStatus));
//   }
//   if (input.originalRosterStatus !== undefined) assignment.originalRosterStatus = normalizeOptional(input.originalRosterStatus);
//   if (input.transportInstructions !== undefined) assignment.transportInstructions = normalizeOptional(input.transportInstructions);
//   if (input.status !== undefined) assignment.status = input.status;

//   try {
//     await assignment.save();
//     const populated = await RosterAssignment.findById(id)
//       .populate("driverId")
//       .populate("cabId")
//       .populate("routeId")
//       .populate("shiftId")
//       .populate("rosterId");
//     await rebuildDailyTransportRecordForGroup(oldGroup);
//     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     if (roster?.status === "PUBLISHED") {
//       await sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED");
//     }
//     await logAudit({ action: "ROSTER_ASSIGNMENT_UPDATED", entity: "RosterAssignment", entityId: assignment._id.toString(), oldValue, newValue: assignment.toObject() });
//     return serializeAssignment(populated as any, employeeLookup);
//   } catch (error) {
//     const mappedError = mapDuplicateRosterError(error);
//     if (mappedError) throw mappedError;
//     throw error;
//   }
// };

// export const deleteRosterAssignment = async (id: string) => {
//   const assignment = await RosterAssignment.findById(id);
//   if (!assignment) {
//     throw new ApiError(404, "Roster assignment not found.", "ROSTER_ASSIGNMENT_NOT_FOUND");
//   }

//   const oldValue = assignment.toObject();

//   // Get the old group with converted ObjectIds
//   const oldGroup = {
//     rosterId: toObjectId(assignment.rosterId),
//     rosterDate: assignment.rosterDate,
//     shiftId: toObjectId(assignment.shiftId),
//     driverId: toObjectId(assignment.driverId),
//     cabId: toObjectId(assignment.cabId),
//     routeId: toObjectId(assignment.routeId),
//   };

//   await ensureRoster(String(assignment.rosterId));
//   await assignment.deleteOne();
//   await rebuildDailyTransportRecordForGroup(oldGroup);
//   await logAudit({ action: "ROSTER_ASSIGNMENT_DELETED", entity: "RosterAssignment", entityId: id, oldValue });
// };

// // ========== DASHBOARD FUNCTIONS ==========

// export const getDriverDashboard = async (driverId: string, rosterDate: Date = new Date()) => {
//   const selectedRosterDate = toRosterRangeDate(rosterDate);
//   const publishedRosters = await WeeklyRoster.find({
//     status: "PUBLISHED",
//     weekStartDate: { $lte: selectedRosterDate },
//     weekEndDate: { $gte: selectedRosterDate },
//   }).select("_id");
//   let assignments = await RosterAssignment.find({
//     driverId,
//     rosterDate: selectedRosterDate,
//     rosterId: { $in: publishedRosters.map((roster) => roster._id) },
//     status: "ASSIGNED",
//   })
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//   .populate("shiftId")
//   .populate("rosterId")
//   .sort({ rosterDate: 1, pickupDateTime: 1 });

//   assignments = assignments.filter((assignment) => (assignment.rosterId as any)?.status === "PUBLISHED");

//   const assignmentIds = assignments.map((assignment) => assignment._id.toString());
//   // Legacy OTP status lookups are paused while QR scans determine stage completion.
//   const employeeIds = Array.from(new Set(assignments.map((assignment) => getIdString(assignment.employeeId)).filter(Boolean)));
//   const [assignmentRequests, employeeRequests] = await Promise.all([
//     assignmentIds.length
//       ? TransportRequest.find({
//           assignmentId: { $in: assignmentIds },
//           requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
//         }).sort({ createdAt: -1, updatedAt: -1 })
//       : [],
//     employeeIds.length
//       ? TransportRequest.find({
//           employeeId: { $in: employeeIds },
//           requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
//         }).sort({ createdAt: -1, updatedAt: -1 })
//       : [],
//   ]);
//   const requestById = new Map<string, (typeof assignmentRequests)[number]>();
//   [...assignmentRequests, ...employeeRequests].forEach((request) => {
//     const id = request._id.toString();
//     if (!requestById.has(id)) requestById.set(id, request);
//   });
//   const requests = Array.from(requestById.values()).sort((left, right) => {
//     const leftTime = new Date(left.updatedAt ?? left.createdAt ?? 0).getTime();
//     const rightTime = new Date(right.updatedAt ?? right.createdAt ?? 0).getTime();
//     return leftTime - rightTime;
//   });
//   const requestLookup = new Map<string, SerializedTransportRequest>();
//   requests.forEach((request) => {
//     const serialized = {
//       id: request._id.toString(),
//       requestType: request.requestType,
//       status: request.status,
//       reason: request.reason,
//       comment: request.comment,
//       reviewComment: request.reviewComment,
//       reviewedAt: request.reviewedAt,
//       reviewedBy: request.reviewedBy?.toString(),
//       employeeId: request.employeeId?.toString(),
//       rosterDate: request.rosterDate,
//       createdAt: request.createdAt,
//       updatedAt: request.updatedAt,
//     };
//     const assignmentKey = requestLookupKey.assignment(request.assignmentId.toString());
//     if (!requestLookup.has(assignmentKey)) {
//       requestLookup.set(assignmentKey, serialized);
//     }
//   });

//   assignments.forEach((assignment) => {
//     const request = resolveTransportRequest(requestLookup, assignment._id.toString(), getIdString(assignment.employeeId), assignment.rosterDate);
//     if (!request || request.status !== "APPROVED") return;
//     if (request.requestType === "CAB_REASSIGNMENT") {
//       (assignment as any).transportStatus = "CAB_ARRANGED";
//       (assignment as any).exceptionReason = request.reviewComment ?? "Cab reassignment approved";
//       (assignment as any).exceptionComment = request.reviewComment;
//       return;
//     }
//     if (request.requestType === "PICKUP_DISCONTINUATION") {
//       (assignment as any).transportStatus = "L";
//       (assignment as any).exceptionReason = request.reviewComment ?? "Pickup discontinuation approved";
//       (assignment as any).exceptionComment = request.reviewComment;
//     }
//   });

//   // WO/leave rows are not part of a driver's regular roster. Keep them visible
//   // only after their existing cab-reassignment request has been approved.
//   // This deliberately leaves the reassignment workflow itself unchanged.
//   const driverDashboardAssignments = assignments.filter((assignment) => {
//     const request = resolveTransportRequest(
//       requestLookup,
//       assignment._id.toString(),
//       getIdString(assignment.employeeId),
//       assignment.rosterDate,
//     );

//     // Once a pickup cancellation is approved, this employee must no longer
//     // appear in the driver's cab group.
//     if (request?.status === "APPROVED" && request.requestType === "PICKUP_DISCONTINUATION") {
//       return false;
//     }

//     const isWeekOffOrLeave = ["WO", "FWO", "L", "UL", "LWP", "BL"].includes(assignment.rosterStatus);
//     if (!isWeekOffOrLeave) return true;

//     return request?.status === "APPROVED" && request.requestType === "CAB_REASSIGNMENT";
//   });

//   const groups = groupAssignmentsForDashboard(
//     await serializeAssignments(driverDashboardAssignments as any[]),
//     requestLookup,
//   );
//   return enrichGroupsWithTripStatus(groups, driverId);
// };

// export const getEmployeeDashboard = async (employeeIdentifiers: string[], rosterDate?: Date) => {
//   const employee = await getTaskManagerEmployeeByIdentifiers(employeeIdentifiers);

//   const { weekStart, weekEnd } = getWeekRange(rosterDate ?? new Date());
//   const publishedRosters = await WeeklyRoster.find({
//     status: "PUBLISHED",
//     weekStartDate: { $lte: weekEnd },
//     weekEndDate: { $gte: weekStart },
//   }).select("_id");
//   const filter: Record<string, unknown> = {
//     employeeId: employee.id,
//     status: "ASSIGNED",
//     rosterDate: { $gte: weekStart, $lte: weekEnd },
//     rosterId: { $in: publishedRosters.map((roster) => roster._id) },
//   };

//   let assignments = await RosterAssignment.find(filter)
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//   .populate("rosterId")
//   .sort({ rosterDate: 1, pickupDateTime: 1 });

//   assignments = assignments.filter((assignment) => (assignment.rosterId as any)?.status === "PUBLISHED");

//   const assignmentIds = assignments.map((assignment) => assignment._id.toString());
//   const [assignmentRequests, employeeRequests] = await Promise.all([
//     assignmentIds.length
//       ? TransportRequest.find({
//           assignmentId: { $in: assignmentIds },
//           requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
//         }).sort({ createdAt: -1, updatedAt: -1 })
//       : [],
//     TransportRequest.find({
//       employeeId: employee._id,
//       rosterDate: { $gte: weekStart, $lte: weekEnd },
//       requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
//     }).sort({ createdAt: -1, updatedAt: -1 }),
//   ]);
//   const requestById = new Map<string, (typeof assignmentRequests)[number]>();
//   [...assignmentRequests, ...employeeRequests].forEach((request) => {
//     const id = request._id.toString();
//     if (!requestById.has(id)) requestById.set(id, request);
//   });
//   const requests = Array.from(requestById.values()).sort((left, right) => {
//     const leftTime = new Date(left.updatedAt ?? left.createdAt ?? 0).getTime();
//     const rightTime = new Date(right.updatedAt ?? right.createdAt ?? 0).getTime();
//     return leftTime - rightTime;
//   });
//   const requestLookup = new Map<string, SerializedTransportRequest>();
//   requests.forEach((request) => {
//     const serialized = {
//       id: request._id.toString(),
//       requestType: request.requestType,
//       status: request.status,
//       reason: request.reason,
//       comment: request.comment,
//       reviewComment: request.reviewComment,
//       reviewedAt: request.reviewedAt,
//       reviewedBy: request.reviewedBy?.toString(),
//       employeeId: request.employeeId?.toString(),
//       rosterDate: request.rosterDate,
//       createdAt: request.createdAt,
//       updatedAt: request.updatedAt,
//     };
//     const assignmentKey = requestLookupKey.assignment(request.assignmentId.toString());
//     if (!requestLookup.has(assignmentKey)) {
//       requestLookup.set(assignmentKey, serialized);
//     }
//   });

//   return groupAssignmentsForDashboard(
//     await serializeAssignments(assignments as any[]),
//     requestLookup,
//   );
// };

// export const getManagerSummary = async (rosterDate: Date = new Date()) => {
//   const key = toDateKey(rosterDate);
//   const assignments = await RosterAssignment.find({
//     rosterDate: toRosterRangeDate(rosterDate),
//     status: "ASSIGNED",
//   })
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId");

//   const publishedAssignments = assignments.filter((assignment) => {
//     const roster = assignment.rosterId as any;
//     return roster?.status === "PUBLISHED";
//   });

//   const active = await serializeAssignments(publishedAssignments as any[]);
//   const uniqueDrivers = new Set(active.map((assignment) => String(assignment.driverId)));
//   const uniqueCabs = new Set(active.map((assignment) => String(assignment.cabId)));
//   const uniqueRoutes = new Set(active.map((assignment) => String(assignment.routeId)));
//   const statusCounts = active.reduce<Record<string, number>>((counts, assignment) => {
//     const status = String(assignment.transportStatus ?? assignment.rosterStatus ?? "UNKNOWN");
//     counts[status] = (counts[status] ?? 0) + 1;
//     return counts;
//   }, {});

//   const groups = groupAssignmentsByCabDriverRouteShift(active);

//   return {
//     rosterDate: key,
//     totalEmployeesAssigned: active.length,
//     driversAssigned: uniqueDrivers.size,
//     cabsUsed: uniqueCabs.size,
//     routes: uniqueRoutes.size,
//     statusCounts,
//     groups,
//   };
// };

// // ========== HELPER FUNCTIONS ==========

// const groupAssignmentsByCabDriverRouteShift = (assignments: Array<ReturnType<typeof serializeAssignment>>) => {
//   const grouped = new Map<string, any>();

//   assignments.forEach((assignment) => {
//     const key = [
//       assignment.rosterDate instanceof Date ? assignment.rosterDate.toISOString().slice(0, 10) : String(assignment.rosterDate),
//       assignment.shiftId,
//       assignment.cabId,
//       assignment.routeId,
//       assignment.driverId,
//     ].join("|");

//     const existing =
//       grouped.get(key) ??
//       {
//         rosterDate: assignment.rosterDate,
//         shiftId: assignment.shiftId,
//         cabId: assignment.cabId,
//         routeId: assignment.routeId,
//         driverId: assignment.driverId,
//         driver: assignment.driver,
//         cab: assignment.cab,
//         route: assignment.route,
//         shift: assignment.shift,
//         employees: [],
//       };
//     existing.employees.push({
//       id: assignment.id,
//       employee: assignment.employee,
//       pickupLocation: assignment.pickupLocation,
//       pickupDateTime: assignment.pickupDateTime,
//       dropLocation: assignment.dropLocation,
//       dropDateTime: assignment.dropDateTime,
//       startDropDateTime: assignment.startDropDateTime,
//       endDropDateTime: assignment.endDropDateTime,
//       status: assignment.status,
//       transportInstructions: assignment.transportInstructions,
//       rosterStatus: assignment.rosterStatus,
//       originalRosterStatus: assignment.originalRosterStatus,
//       rosterStatusImported: assignment.rosterStatusImported,
//       transportStatus: assignment.transportStatus,
//       pickupStatus: assignment.pickupStatus,
//       dropStatus: assignment.dropStatus,
//       pickupOtpStatus: assignment.pickupOtpStatus,
//       dropOtpStatus: assignment.dropOtpStatus,
//       endPickupOtpStatus: assignment.endPickupOtpStatus,
//       endDropOtpStatus: assignment.endDropOtpStatus,
//       endPickupLocation: assignment.endPickupLocation,
//       endDropLocation: assignment.endDropLocation,
//       startPickupLocation: assignment.startPickupLocation,
//       startDropLocation: assignment.startDropLocation,
//       calledInformed: assignment.calledInformed,
//       exceptionReason: assignment.exceptionReason,
//       exceptionComment: assignment.exceptionComment,
//       pickupTimestamp: assignment.pickupTimestamp,
//       dropTimestamp: assignment.dropTimestamp,
//       ncnsTimestamp: assignment.ncnsTimestamp,
//     });
//     grouped.set(key, existing);
//   });

//   return Array.from(grouped.values());
// };

// const groupAssignmentsForDashboard = (
//   assignments: Array<ReturnType<typeof serializeAssignment>>,
//   requestLookup?: Map<string, SerializedTransportRequest>,
// ) => {
//   const grouped = new Map<string, any>();
//   assignments.forEach((assignment) => {
//     const rosterDateKey = assignment.rosterDate instanceof Date ? assignment.rosterDate.toISOString().slice(0, 10) : String(assignment.rosterDate);
//     const key = [rosterDateKey, assignment.shiftId, assignment.cabId, assignment.routeId].join("|");
//     const existing =
//       grouped.get(key) ??
//       {
//         rosterDate: assignment.rosterDate,
//         shiftId: assignment.shiftId,
//         cabId: assignment.cabId,
//         routeId: assignment.routeId,
//         cab: assignment.cab,
//         route: assignment.route,
//         shift: assignment.shift,
//         driver: assignment.driver,
//         driverId: assignment.driverId,
//         pickupTripStatus: "NOT_STARTED",
//         dropTripStatus: "NOT_STARTED",
//         employees: [],
//       };
//     const resolvedRequest = resolveTransportRequest(requestLookup, assignment.id, assignment.employeeId, assignment.rosterDate);
//     const request = resolvedRequest && toDateKey(new Date(resolvedRequest.rosterDate ?? 0)) === toDateKey(new Date(assignment.rosterDate)) ? resolvedRequest : undefined;
//     if (resolvedRequest) {
//       console.log("[ROSTER_SERVICE] Dashboard request scope", {
//         assignmentId: assignment.id,
//         assignmentDate: new Date(assignment.rosterDate).toISOString(),
//         requestId: resolvedRequest.id,
//         requestStatus: resolvedRequest.status,
//         requestType: resolvedRequest.requestType,
//         requestDate: resolvedRequest.rosterDate?.toISOString(),
//         dateMatched: Boolean(request),
//       });
//     }
//     const derivedTransportStatus =
//       request?.status === "APPROVED" && request.requestType === "CAB_REASSIGNMENT"
//         ? "CAB_ARRANGED"
//         : request?.status === "APPROVED" && request.requestType === "PICKUP_DISCONTINUATION"
//           ? "L"
//           : assignment.transportStatus;
//     existing.employees.push({
//       id: assignment.id,
//       employee: assignment.employee,
//       transportRequestId: request?.id,
//       transportRequestType: request?.requestType,
//       transportRequestStatus: request?.status,
//       transportRequestReason: request?.reason,
//       transportRequestComment: request?.comment,
//       transportRequestReviewComment: request?.reviewComment,
//       transportRequestReviewedAt: request?.reviewedAt,
//       pickupLocation: assignment.pickupLocation,
//       pickupDateTime: assignment.pickupDateTime,
//       dropLocation: assignment.dropLocation,
//       dropDateTime: assignment.dropDateTime,
//       startDropDateTime: assignment.startDropDateTime,
//       endDropDateTime: assignment.endDropDateTime,
//       status: assignment.status,
//       transportInstructions: assignment.transportInstructions,
//       rosterStatus: assignment.rosterStatus,
//       originalRosterStatus: assignment.originalRosterStatus,
//       rosterStatusImported: assignment.rosterStatusImported,
//       transportStatus: derivedTransportStatus,
//       pickupStatus: assignment.pickupStatus,
//       dropStatus: assignment.dropStatus,
//       pickupOtpStatus: assignment.pickupOtpStatus,
//       dropOtpStatus: assignment.dropOtpStatus,
//       endPickupOtpStatus: assignment.endPickupOtpStatus,
//       endDropOtpStatus: assignment.endDropOtpStatus,
//       endPickupLocation: assignment.endPickupLocation,
//       endDropLocation: assignment.endDropLocation,
//       startPickupLocation: assignment.startPickupLocation,
//       startDropLocation: assignment.startDropLocation,
//       calledInformed: assignment.calledInformed,
//       exceptionReason: assignment.exceptionReason,
//       exceptionComment: assignment.exceptionComment,
//       pickupTimestamp: assignment.pickupTimestamp,
//       dropTimestamp: assignment.dropTimestamp,
//       ncnsTimestamp: assignment.ncnsTimestamp,
//     });
//     grouped.set(key, existing);
//   });
//   return Array.from(grouped.values()).sort((left, right) => {
//     const leftDate = new Date(left.rosterDate).getTime();
//     const rightDate = new Date(right.rosterDate).getTime();
//     return leftDate - rightDate;
//   });
// };

// const enrichGroupsWithTripStatus = async (groups: any[], driverId: string) => {
//   if (groups.length === 0) return groups;
//   const trips = await TripRecord.find({
//     driverId,
//     rosterDate: { $in: groups.map((group) => toRosterRangeDate(new Date(group.rosterDate))) },
//   });
//   const tripByGroup = new Map<string, string>();
//   trips.forEach((trip) => {
//     const key = [
//       trip.rosterDate.toISOString().slice(0, 10),
//       getIdString(trip.shiftId),
//       getIdString(trip.cabId),
//       getIdString(trip.routeId),
//       trip.tripType,
//     ].join("|");
//     tripByGroup.set(key, trip.status);
//   });

//   return groups.map((group) => {
//     const rosterDateKey = new Date(group.rosterDate).toISOString().slice(0, 10);
//     const pickupKey = [rosterDateKey, group.shiftId, group.cabId, group.routeId, "PICKUP"].join("|");
//     const dropKey = [rosterDateKey, group.shiftId, group.cabId, group.routeId, "DROP"].join("|");
//     return {
//       ...group,
//       pickupTripStatus: tripByGroup.get(pickupKey) ?? "NOT_STARTED",
//       dropTripStatus: tripByGroup.get(dropKey) ?? "NOT_STARTED",
//     };
//   });
// };




import { Cab } from "../models/Cab";
import { RosterAssignment } from "../models/RosterAssignment";
import { Shift } from "../models/Shift";
import { TripRecord } from "../models/TripRecord";
import { TripLocationPoint } from "../models/TripLocationPoint";
import { TransportRequest } from "../models/TransportRequest";
import { TransportRoute } from "../models/TransportRoute";
import { User } from "../models/User";
import { WeeklyRoster } from "../models/WeeklyRoster";
import { ApiError } from "../utils/apiError";
import type { AuthUser } from "../models/User";
import type { CreateRosterInput, ListRostersQuery, UpdateRosterInput } from "../validators/rosterSchemas";
import type {
  BulkRosterAssignmentInput,
  CreateRosterAssignmentInput,
  ListRosterAssignmentsQuery,
  UpdateRosterAssignmentInput,
} from "../validators/rosterAssignmentSchemas";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment, rebuildDailyTransportRecordForGroup } from "./dailyTransportService";
import { sendRosterEmails, sendRosterEmailForAssignment } from "./rosterEmailService";
import { deriveInitialTransportState } from "./transportRules";
import {
  ensureTaskManagerEmployee,
  ensureTaskManagerEmployees,
  getTaskManagerEmployeeByIdentifiers,
  getTaskManagerEmployeesByIds,
  type TaskManagerEmployeeRecord,
} from "./employeeService";
import mongoose, { Types } from "mongoose";

type SerializedEntity = Record<string, unknown> & { id?: string };
type SerializedTransportRequest = {
  id: string;
  requestType: string;
  status: string;
  reason: string;
  comment?: string;
  reviewComment?: string;
  reviewedAt?: Date;
  reviewedBy?: string;
  employeeId?: string;
  rosterDate?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const formatDateOnly = (value: Date): string => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDateKey = (value: Date): string => formatDateOnly(new Date(value));

const requestLookupKey = {
  assignment: (assignmentId: string) => `assignment:${assignmentId}`,
  employeeDate: (employeeId: string, rosterDate: Date | string) => `employee-date:${employeeId}|${toDateKey(new Date(rosterDate))}`,
  employee: (employeeId: string) => `employee:${employeeId}`,
} as const;

const resolveTransportRequest = (
  lookup: Map<string, SerializedTransportRequest> | undefined,
  assignmentId: string,
  employeeId?: string,
  rosterDate?: Date | string,
) => {
  if (!lookup) return undefined;
  return lookup.get(requestLookupKey.assignment(assignmentId));
};

const getIdString = (value: unknown): string => {
  if (isRecord(value) && "_id" in value) {
    return String((value as { _id: { toString(): string } })._id);
  }
  return String(value);
};

const toObjectId = (value: unknown): Types.ObjectId => {
  if (value instanceof Types.ObjectId) {
    return value;
  }
  if (typeof value === "string") {
    return new Types.ObjectId(value);
  }
  if (typeof value === "object" && value !== null && "_id" in value) {
    return (value as { _id: Types.ObjectId })._id;
  }
  return new Types.ObjectId(String(value));
};

const serializeUser = (value: unknown): AuthUser | unknown => {
  if (isRecord(value) && typeof value.toAuthUser === "function") {
    return value.toAuthUser();
  }
  return value;
};

const serializeCab = (value: unknown): unknown => {
  if (isRecord(value) && typeof value.toCab === "function") {
    return value.toCab();
  }
  return value;
};

const serializeRoute = (value: unknown): unknown => {
  if (isRecord(value) && typeof value.toTransportRoute === "function") {
    return value.toTransportRoute();
  }
  return value;
};

const serializeShift = (value: unknown): unknown => {
  if (isRecord(value) && typeof value.toShift === "function") {
    return value.toShift();
  }
  return value;
};

const serializeRoster = (value: unknown): SerializedEntity => {
  if (isRecord(value) && typeof value.toRoster === "function") {
    return { ...value.toRoster(), createdBy: serializeUser(value.createdBy) };
  }
  return value as SerializedEntity;
};

const serializeAssignment = (
  assignment: {
    _id: { toString(): string };
    rosterId: unknown;
    rosterDate: Date;
    employeeId?: unknown;
    driverId?: unknown;
    cabId?: unknown;
    routeId?: unknown;
    shiftId?: unknown;
    pickupLocation: string;
    shiftStartDateTime: Date;
    shiftEndDateTime: Date;
    pickupDateTime: Date;
    dropLocation: string;
    dropDateTime: Date;
    startDropDateTime?: Date;
    endDropDateTime?: Date;
    rosterStatus?: string;
    originalRosterStatus?: string;
    rosterStatusImported?: boolean;
    transportStatus?: string;
    exceptionReason?: string;
    exceptionComment?: string;
    pickupStatus?: string;
    dropStatus?: string;
    pickupOtpStatus?: string;
    dropOtpStatus?: string;
    endPickupOtpStatus?: string;
    endDropOtpStatus?: string;
    calledInformed?: boolean;
    calledInformedAt?: Date;
    pickupTimestamp?: Date;
    dropTimestamp?: Date;
    ncnsTimestamp?: Date;
    pickupLocationData?: unknown;
    dropLocationData?: unknown;
    startPickupLocation?: unknown;
    endPickupLocation?: unknown;
    startDropLocation?: unknown;
    endDropLocation?: unknown;
    liveDriverLocation?: unknown;
    liveTrackingStage?: "PICKUP" | "DROP";
    transportInstructions?: string;
    status: string;
    createdAt?: Date;
    updatedAt?: Date;
    roster?: unknown;
  },
  employeeLookup?: Map<string, TaskManagerEmployeeRecord>,
) => {
  const employeeId = getIdString(assignment.employeeId);
  const employee = employeeLookup?.get(employeeId) ?? {
    id: employeeId,
    _id: employeeId,
    name: "Unknown employee",
    accountType: "employee",
    isActive: false,
  };

  return {
    id: assignment._id.toString(),
    rosterId: getIdString(assignment.rosterId),
    rosterDate: assignment.rosterDate,
    employeeId,
    driverId: getIdString(assignment.driverId),
    cabId: getIdString(assignment.cabId),
    routeId: getIdString(assignment.routeId),
    shiftId: getIdString(assignment.shiftId),
    pickupLocation: assignment.pickupLocation,
    shiftStartDateTime: assignment.shiftStartDateTime,
    shiftEndDateTime: assignment.shiftEndDateTime,
    pickupDateTime: assignment.pickupDateTime,
    dropLocation: assignment.dropLocation,
    dropDateTime: assignment.dropDateTime,
    startDropDateTime: assignment.startDropDateTime,
    endDropDateTime: assignment.endDropDateTime,
    rosterStatus: assignment.rosterStatus ?? "P",
    originalRosterStatus: assignment.originalRosterStatus,
    rosterStatusImported: assignment.rosterStatusImported ?? false,
    transportStatus: assignment.transportStatus ?? "PENDING",
    exceptionReason: assignment.exceptionReason,
    exceptionComment: assignment.exceptionComment,
    pickupStatus: assignment.pickupStatus ?? "NOT_STARTED",
    dropStatus: assignment.dropStatus ?? "NOT_STARTED",
    pickupOtpStatus: assignment.pickupOtpStatus ?? "NOT_GENERATED",
    dropOtpStatus: assignment.dropOtpStatus ?? "NOT_GENERATED",
    endPickupOtpStatus: assignment.endPickupOtpStatus ?? "NOT_GENERATED",
    endDropOtpStatus: assignment.endDropOtpStatus ?? "NOT_GENERATED",
    endPickupLocation: assignment.endPickupLocation,
    endDropLocation: assignment.endDropLocation,
    calledInformed: assignment.calledInformed ?? false,
    calledInformedAt: assignment.calledInformedAt,
    pickupTimestamp: assignment.pickupTimestamp,
    dropTimestamp: assignment.dropTimestamp,
    ncnsTimestamp: assignment.ncnsTimestamp,
    pickupLocationData: assignment.pickupLocationData,
    dropLocationData: assignment.dropLocationData,
    startPickupLocation: assignment.startPickupLocation,
    startDropLocation: assignment.startDropLocation,
    liveDriverLocation: assignment.liveDriverLocation,
    liveTrackingStage: assignment.liveTrackingStage,
    transportInstructions: assignment.transportInstructions,
    status: assignment.status,
    createdAt: assignment.createdAt,
    updatedAt: assignment.updatedAt,
    employee,
    driver: serializeUser(assignment.driverId),
    cab: serializeCab(assignment.cabId),
    route: serializeRoute(assignment.routeId),
    shift: serializeShift(assignment.shiftId),
    roster: isRecord(assignment.roster) ? serializeRoster(assignment.roster) : assignment.roster,
  };
};

const serializeAssignments = async (
  assignments: Array<Parameters<typeof serializeAssignment>[0]>,
  employeeLookup?: Map<string, TaskManagerEmployeeRecord>,
) => {
  const lookup = employeeLookup ?? await getTaskManagerEmployeesByIds(
    assignments.map((assignment) => getIdString(assignment.employeeId)),
  );
  return assignments.map((assignment) => serializeAssignment(assignment, lookup));
};

const populateRosterAssignments = () =>
  RosterAssignment.find()
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ rosterDate: 1, pickupDateTime: 1, createdAt: -1 });

const normalizeOptional = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const parseDateKey = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return formatDateOnly(date);
};

const mapDuplicateRosterError = (error: unknown): ApiError | null => {
  if (typeof error !== "object" || error === null || (error as { code?: number }).code !== 11000) {
    return null;
  }
  const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
  if (keyValue.rosterId && keyValue.employeeId) {
    return new ApiError(409, "This employee is already assigned in the roster.", "ROSTER_EMPLOYEE_ALREADY_ASSIGNED", keyValue);
  }
  return new ApiError(409, "Duplicate roster assignment value already exists.", "DUPLICATE_ROSTER_ASSIGNMENT_VALUE", keyValue);
};

const ensureRoster = async (rosterId: string) => {
  const roster = await WeeklyRoster.findById(rosterId);
  if (!roster) {
    throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
  }
  return roster;
};

const ensureDraftRoster = async (rosterId: string) => {
  const roster = await ensureRoster(rosterId);
  if (roster.status !== "DRAFT") {
    throw new ApiError(400, "Published rosters cannot be modified.", "ROSTER_PUBLISHED");
  }
  return roster;
};

const ensureDriver = async (driverId: string) => {
  const driver = await User.findById(driverId);
  if (!driver) {
    throw new ApiError(404, "Driver not found.", "DRIVER_NOT_FOUND");
  }
  if (driver.role !== "DRIVER") {
    throw new ApiError(400, "The selected user is not a driver.", "INVALID_ROLE");
  }
  if (!driver.isActive) {
    throw new ApiError(400, "Inactive drivers cannot be assigned.", "DRIVER_INACTIVE");
  }
  return driver;
};

const ensureCab = async (cabId: string) => {
  const cab = await Cab.findById(cabId);
  if (!cab) {
    throw new ApiError(404, "Cab not found.", "CAB_NOT_FOUND");
  }
  if (!cab.isActive) {
    throw new ApiError(400, "Inactive cabs cannot be assigned.", "CAB_INACTIVE");
  }
  return cab;
};

const ensureRoute = async (routeId: string) => {
  const route = await TransportRoute.findById(routeId);
  if (!route) {
    throw new ApiError(404, "Route not found.", "ROUTE_NOT_FOUND");
  }
  if (!route.isActive) {
    throw new ApiError(400, "Inactive routes cannot be assigned.", "ROUTE_INACTIVE");
  }
  return route;
};

const ensureShift = async (shiftId: string) => {
  const shift = await Shift.findById(shiftId);
  if (!shift) {
    throw new ApiError(404, "Shift not found.", "SHIFT_NOT_FOUND");
  }
  if (!shift.isActive) {
    throw new ApiError(400, "Inactive shifts cannot be assigned.", "SHIFT_INACTIVE");
  }
  return shift;
};

const getBulkAssignmentRows = (input: BulkRosterAssignmentInput) => {
  if (input.employeeAssignments?.length) {
    return input.employeeAssignments.map((assignment) => ({
      employeeId: assignment.employeeId,
      pickupLocation: assignment.pickupLocation.trim(),
      pickupTime: assignment.pickupTime.trim(),
      startDropTime: assignment.startDropTime.trim(),
      endDropTime: assignment.endDropTime.trim(),
    }));
  }

  return (input.employeeIds ?? []).map((employeeId) => ({
    employeeId,
    pickupLocation: input.pickupLocation?.trim() ?? "",
    pickupTime: "",
    startDropTime: "",
    endDropTime: "",
  }));
};

// Get bulk roster dates with proper timezone handling
const getBulkRosterDates = (input: BulkRosterAssignmentInput): Date[] => {
  console.log('===== getBulkRosterDates START =====');
  console.log('Input rosterDates:', input.rosterDates);
  console.log('Input rosterDate:', input.rosterDate);

  const dates = input.rosterDates?.length ? input.rosterDates : input.rosterDate ? [input.rosterDate] : [];
  console.log('Raw dates array:', dates);

  if (dates.length === 0) {
    throw new ApiError(400, "At least one roster date is required.", "ROSTER_DATE_REQUIRED");
  }

  // Normalize dates and deduplicate
  const uniqueDateKeys = new Set<string>();
  const normalizedDates: Date[] = [];

  for (const date of dates) {
    // Convert to Date if string
    const dateObj = date instanceof Date ? date : new Date(date);
    console.log(`Processing date: ${date}, as Date: ${dateObj.toISOString()}`);

    // Roster dates are calendar dates. Keep the UTC date produced by the API
    // schema instead of letting the server timezone shift it to the prior day.
    const normalized = toRosterRangeDate(dateObj);
    const key = normalized.toISOString().slice(0, 10);
    console.log(`Normalized: ${normalized.toISOString()}, key: ${key}`);

    if (!uniqueDateKeys.has(key)) {
      uniqueDateKeys.add(key);
      normalizedDates.push(normalized);
    }
  }

  const sortedDates = normalizedDates.sort((a, b) => a.getTime() - b.getTime());
  console.log('Final sorted dates:', sortedDates.map(d => d.toISOString()));
  console.log('===== getBulkRosterDates END =====');

  return sortedDates;
};

// Helper: Combine date with a Date object's time, treating the Date's time as IST (server-TZ safe)
const combineDateWithIstDate = (date: Date, timeSource: Date, dayOffset = 0): Date => {
  const [year, month, day] = date.toISOString().slice(0, 10).split("-").map(Number);
  const istFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const [h, m] = istFormatter.format(timeSource).split(":").map(Number);
  return new Date(Date.UTC(year, month - 1, day + dayOffset, h, m) - 330 * 60_000);
};

// Helper: Combine date with a time string (HH:mm) treating it as IST (server-TZ safe)
const combineDateWithIstTime = (date: Date, time: string, dayOffset = 0): Date => {
  const [year, month, day] = date.toISOString().slice(0, 10).split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(Date.UTC(year, month - 1, day + dayOffset, hours, minutes) - 330 * 60_000);
};

// Roster service dates keep after-midnight shifts (12:00 AM–2:59 AM) with the prior workday.
const usesNextCalendarDayForEarlyMorningShift = (shiftStartTime: string): number => {
  const [hour] = shiftStartTime.split(":").map(Number);
  return Number.isFinite(hour) && hour < 3 ? 1 : 0;
};

const getDailyTransportGroup = (assignment: {
  rosterId: unknown;
  rosterDate: Date;
  shiftId: unknown;
  driverId: unknown;
  cabId: unknown;
  routeId: unknown;
}) => ({
  rosterId: toObjectId(assignment.rosterId),
  rosterDate: assignment.rosterDate,
  shiftId: toObjectId(assignment.shiftId),
  driverId: toObjectId(assignment.driverId),
  cabId: toObjectId(assignment.cabId),
  routeId: toObjectId(assignment.routeId),
});

// Normalize date to start of day in local timezone
const toRosterRangeDate = (value: Date | string): Date => {
  // Roster dates are calendar dates, not instants. The API validator can turn
  // YYYY-MM-DD into a UTC-midnight Date, so use UTC components to avoid moving
  // that date to the previous day in timezones west of UTC.
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) {
    throw new ApiError(400, "Invalid date provided.", "INVALID_DATE");
  }
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
};

const getWeekRange = (value: Date) => {
  const date = toRosterRangeDate(value);
  const weekStart = new Date(date);
  const dayOffset = (weekStart.getUTCDay() + 6) % 7;
  weekStart.setUTCDate(weekStart.getUTCDate() - dayOffset);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
  return { weekStart, weekEnd };
};

// Ensure roster date falls within the week
const ensureRosterDateWithinWeek = (roster: { weekStartDate: Date; weekEndDate: Date }, rosterDate: Date) => {
  console.log('===== ensureRosterDateWithinWeek START =====');

  // Normalize all dates to start of day for comparison
  const date = toRosterRangeDate(rosterDate);
  const start = toRosterRangeDate(roster.weekStartDate);
  const end = toRosterRangeDate(roster.weekEndDate);

  console.log(`Roster date to validate: ${date.toISOString().slice(0, 10)} (${date.getTime()})`);
  console.log(`Week start: ${start.toISOString().slice(0, 10)} (${start.getTime()})`);
  console.log(`Week end: ${end.toISOString().slice(0, 10)} (${end.getTime()})`);

  // Check if date is within range
  const isWithinRange = date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
  console.log(`Is within range? ${isWithinRange}`);

  if (!isWithinRange) {
    console.log(`ERROR: Date ${date.toISOString().slice(0, 10)} is outside week range ${start.toISOString().slice(0, 10)} - ${end.toISOString().slice(0, 10)}`);
    throw new ApiError(
      400,
      `Roster date ${date.toISOString().slice(0, 10)} must fall within the selected roster week (${start.toISOString().slice(0, 10)} - ${end.toISOString().slice(0, 10)}).`,
      "INVALID_ROSTER_DATE"
    );
  }

  console.log('===== ensureRosterDateWithinWeek END =====');
};

const buildRosterFilter = (query: ListRostersQuery): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};
  if (query.status) {
    filter.status = query.status;
  }
  if (query.rosterDate) {
    const dateKey = parseDateKey(query.rosterDate);
    filter.$expr = {
      $and: [
        { $lte: [{ $dateToString: { format: "%Y-%m-%d", date: "$weekStartDate" } }, dateKey] },
        { $gte: [{ $dateToString: { format: "%Y-%m-%d", date: "$weekEndDate" } }, dateKey] },
      ],
    };
  }
  return filter;
};

// ========== EXPORTED FUNCTIONS ==========

export const listRosters = async (query: ListRostersQuery) => {
  const filter = buildRosterFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    WeeklyRoster.find(filter).populate("createdBy").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    WeeklyRoster.countDocuments(filter),
  ]);

  const rosterIds = items.map((roster) => roster._id.toString());
  const assignments = rosterIds.length
    ? await RosterAssignment.find({ rosterId: { $in: rosterIds } })
      .populate("driverId")
      .populate("cabId")
      .populate("routeId")
      .populate("shiftId")
      .sort({ pickupDateTime: 1 })
    : [];

  const serializedAssignments = await serializeAssignments(assignments as any[]);
  const assignmentsByRoster = new Map<string, unknown[]>();
  assignments.forEach((assignment, index) => {
    const rosterId = getIdString(assignment.rosterId);
    const list = assignmentsByRoster.get(rosterId) ?? [];
    list.push(serializedAssignments[index]);
    assignmentsByRoster.set(rosterId, list);
  });

  return {
    items: items.map((roster) => {
      const serialized = serializeRoster(roster);
      return {
        ...serialized,
        assignments: assignmentsByRoster.get(roster._id.toString()) ?? [],
      };
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getRosterById = async (id: string) => {
  const roster = await WeeklyRoster.findById(id).populate("createdBy");
  if (!roster) {
    throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
  }
  const assignments = await RosterAssignment.find({ rosterId: roster._id })
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .sort({ pickupDateTime: 1 });
  return {
    roster: {
      ...serializeRoster(roster),
      assignments: await serializeAssignments(assignments as any[]),
    },
  };
};

export const createRoster = async (input: CreateRosterInput, createdBy: string) => {
  const weekStartDate = toRosterRangeDate(input.weekStartDate);
  const weekEndDate = toRosterRangeDate(input.weekEndDate);
  if (weekEndDate.getTime() < weekStartDate.getTime()) {
    throw new ApiError(400, "Week end date must be on or after the start date.", "INVALID_ROSTER_WEEK");
  }

  const existingRoster = await WeeklyRoster.findOne({ weekStartDate, weekEndDate }).populate("createdBy");
  if (existingRoster) {
    return serializeRoster(existingRoster);
  }

  const roster = await WeeklyRoster.create({
    weekStartDate,
    weekEndDate,
    status: "DRAFT",
    createdBy,
  });
  return serializeRoster(roster);
};

export const deleteRoster = async (id: string, actor?: AuthUser, ip?: string) => {
  const roster = await ensureRoster(id);
  const assignments = await RosterAssignment.find({ rosterId: id })
    .select("_id rosterId rosterDate shiftId driverId cabId routeId");

  const affectedGroups = new Map<string, Parameters<typeof rebuildDailyTransportRecordForGroup>[0]>();

  assignments.forEach((assignment) => {
    const group: Parameters<typeof rebuildDailyTransportRecordForGroup>[0] = {
      rosterId: assignment.rosterId,
      rosterDate: assignment.rosterDate,
      shiftId: assignment.shiftId,
      driverId: assignment.driverId,
      cabId: assignment.cabId,
      routeId: assignment.routeId,
    };
    const key = [
      getIdString(group.rosterId),
      parseDateKey(group.rosterDate),
      getIdString(group.shiftId),
      getIdString(group.driverId),
      getIdString(group.cabId),
      getIdString(group.routeId),
    ].join("|");
    affectedGroups.set(key, group);
  });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await RosterAssignment.deleteMany({ rosterId: id }, { session });
      await WeeklyRoster.deleteOne({ _id: id }, { session });
    });
  } finally {
    await session.endSession();
  }

  await Promise.all(Array.from(affectedGroups.values()).map((group) => rebuildDailyTransportRecordForGroup(group)));
  await logAudit({ actor, action: "ROSTER_DELETED", entity: "WeeklyRoster", entityId: roster._id.toString(), oldValue: roster.toObject(), ip });
};

export const updateRoster = async (id: string, input: UpdateRosterInput) => {
  const roster = await ensureDraftRoster(id);
  if (input.weekStartDate !== undefined) roster.weekStartDate = toRosterRangeDate(input.weekStartDate);
  if (input.weekEndDate !== undefined) roster.weekEndDate = toRosterRangeDate(input.weekEndDate);
  if (input.status !== undefined) roster.status = input.status;
  if (roster.weekEndDate.getTime() < roster.weekStartDate.getTime()) {
    throw new ApiError(400, "Week end date must be on or after the start date.", "INVALID_ROSTER_WEEK");
  }
  await roster.save();
  return serializeRoster(roster);
};

const validateRosterAssignmentsForPublish = async (rosterId: string) => {
  const roster = await ensureRoster(rosterId);
  const assignments = await RosterAssignment.find({ rosterId }).populate("cabId").populate("shiftId");
  if (assignments.length === 0) {
    throw new ApiError(400, "Roster must have at least one assignment before publishing.", "ROSTER_EMPTY");
  }

  for (const assignment of assignments) {
    if (assignment.status !== "ASSIGNED") {
      continue;
    }
    await ensureTaskManagerEmployee(getIdString(assignment.employeeId));
    await ensureDriver(getIdString(assignment.driverId));
    await ensureCab(getIdString(assignment.cabId));
    await ensureRoute(getIdString(assignment.routeId));
    await ensureShift(getIdString(assignment.shiftId));
    ensureRosterDateWithinWeek(roster as any, assignment.rosterDate);
    if (assignment.dropDateTime.getTime() <= assignment.pickupDateTime.getTime()) {
      throw new ApiError(400, "Drop datetime must be after pickup datetime.", "INVALID_DROP_DATETIME");
    }
    if (assignment.shiftEndDateTime.getTime() <= assignment.shiftStartDateTime.getTime()) {
      throw new ApiError(400, "Shift end datetime must be after shift start datetime.", "INVALID_SHIFT_DATETIME");
    }
  }
};

export const publishRoster = async (id: string, actor?: AuthUser, ip?: string) => {
  const roster = await ensureRoster(id);
  if (roster.status === "PUBLISHED") {
    return serializeRoster(roster);
  }
  await validateRosterAssignmentsForPublish(id);
  roster.status = "PUBLISHED";
  await roster.save();
  const assignments = await RosterAssignment.find({ rosterId: id, status: "ASSIGNED" });
  await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
  await logAudit({ actor, action: "ROSTER_PUBLISHED", entity: "WeeklyRoster", entityId: roster._id.toString(), ip });
  await sendRosterEmails(id, "ROSTER_PUBLISHED");
  return serializeRoster(roster);
};

// ========== ROSTER ASSIGNMENT FUNCTIONS ==========

export const listRosterAssignments = async (query: ListRosterAssignmentsQuery) => {
  const rosterFilter: Record<string, unknown> = {};
  if (query.rosterId) rosterFilter.rosterId = query.rosterId;
  if (query.rosterDate) {
    rosterFilter.rosterDate = toRosterRangeDate(query.rosterDate);
  }
  if (query.status) {
    rosterFilter.status = query.status;
  }
  if (query.driverId) rosterFilter.driverId = query.driverId;
  if (query.cabId) rosterFilter.cabId = query.cabId;
  if (query.routeId) rosterFilter.routeId = query.routeId;
  if (query.shiftId) rosterFilter.shiftId = query.shiftId;

  const normalizedSearch = query.search?.trim().toLowerCase();
  const skip = (query.page - 1) * query.limit;
  const [items, total] = normalizedSearch
    ? await Promise.all([
      RosterAssignment.find(rosterFilter)
        .populate("driverId")
        .populate("cabId")
        .populate("routeId")
        .populate("shiftId")
        .populate("rosterId")
        .sort({ rosterDate: 1, pickupDateTime: 1 }),
      RosterAssignment.countDocuments(rosterFilter),
    ])
    : await Promise.all([
      RosterAssignment.find(rosterFilter)
        .populate("driverId")
        .populate("cabId")
        .populate("routeId")
        .populate("shiftId")
        .populate("rosterId")
        .sort({ rosterDate: 1, pickupDateTime: 1 })
        .skip(skip)
        .limit(query.limit),
      RosterAssignment.countDocuments(rosterFilter),
    ]);

  const employeeLookup = await getTaskManagerEmployeesByIds(
    items.map((assignment) => getIdString(assignment.employeeId)),
  );
  const filteredItems = normalizedSearch
    ? items.filter((assignment) => {
      const employee = employeeLookup.get(getIdString(assignment.employeeId));
      const driver = serializeUser((assignment as any).driverId) as { name?: string; email?: string; vehicleNumber?: string } | undefined;
      const cab = serializeCab((assignment as any).cabId) as { cabNumber?: string; registrationNumber?: string } | undefined;
      const route = serializeRoute((assignment as any).routeId) as { routeName?: string; routeCode?: string } | undefined;
      const shift = serializeShift((assignment as any).shiftId) as { shiftName?: string; shiftCode?: string } | undefined;
      return (
        employee?.name.toLowerCase().includes(normalizedSearch) ||
        employee?.empId?.toLowerCase().includes(normalizedSearch) ||
        employee?.username?.toLowerCase().includes(normalizedSearch) ||
        employee?.pseudoName?.toLowerCase().includes(normalizedSearch) ||
        driver?.name?.toLowerCase().includes(normalizedSearch) ||
        driver?.email?.toLowerCase().includes(normalizedSearch) ||
        driver?.vehicleNumber?.toLowerCase().includes(normalizedSearch) ||
        cab?.cabNumber?.toLowerCase().includes(normalizedSearch) ||
        cab?.registrationNumber?.toLowerCase().includes(normalizedSearch) ||
        route?.routeName?.toLowerCase().includes(normalizedSearch) ||
        route?.routeCode?.toLowerCase().includes(normalizedSearch) ||
        shift?.shiftName?.toLowerCase().includes(normalizedSearch) ||
        shift?.shiftCode?.toLowerCase().includes(normalizedSearch)
      );
    })
    : items;

  const filteredTotal = normalizedSearch ? filteredItems.length : total;
  const paginatedItems = normalizedSearch ? filteredItems.slice(skip, skip + query.limit) : filteredItems;

  return {
    items: paginatedItems.map((assignment) => serializeAssignment(assignment as any, employeeLookup)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total: filteredTotal,
      pages: Math.ceil(filteredTotal / query.limit),
    },
  };
};

export const createRosterAssignment = async (input: CreateRosterAssignmentInput) => {
  const roster = await ensureRoster(input.rosterId);
  ensureRosterDateWithinWeek(roster as any, input.rosterDate);
  const employee = await ensureTaskManagerEmployee(input.employeeId);
  await ensureDriver(input.driverId);
  await ensureCab(input.cabId);
  await ensureRoute(input.routeId);
  await ensureShift(input.shiftId);
  const initialState = deriveInitialTransportState(input.rosterStatus);

  try {
    const assignment = await RosterAssignment.create({
      rosterId: input.rosterId,
      rosterDate: toRosterRangeDate(input.rosterDate),
      employeeId: input.employeeId,
      driverId: input.driverId,
      cabId: input.cabId,
      routeId: input.routeId,
      shiftId: input.shiftId,
      pickupLocation: input.pickupLocation.trim(),
      shiftStartDateTime: input.shiftStartDateTime ?? input.pickupDateTime,
      shiftEndDateTime: input.shiftEndDateTime ?? input.dropDateTime,
      pickupDateTime: input.pickupDateTime,
      dropLocation: input.dropLocation.trim(),
      dropDateTime: input.dropDateTime,
      startDropDateTime: input.startDropDateTime,
      endDropDateTime: input.endDropDateTime,
      rosterStatus: input.rosterStatus,
      originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
      ...initialState,
      transportInstructions: normalizeOptional(input.transportInstructions),
      status: input.status,
    });
    const populated = await RosterAssignment.findById(assignment._id)
      .populate("driverId")
      .populate("cabId")
      .populate("routeId")
      .populate("shiftId")
      .populate("rosterId");
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    if (roster.status === "PUBLISHED") {
      await sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED");
    }
    return serializeAssignment(populated as any, new Map([[employee.id, employee]]));
  } catch (error) {
    const mappedError = mapDuplicateRosterError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

// Create bulk roster assignments with proper date handling
export const createBulkRosterAssignments = async (input: BulkRosterAssignmentInput) => {
  console.log('===== createBulkRosterAssignments START =====');
  console.log('Input received:', JSON.stringify(input, (key, value) => {
    if (value instanceof Date) return value.toISOString();
    return value;
  }, 2));

  const roster = await ensureRoster(input.rosterId);
  console.log(`Roster found: ${roster._id}, week: ${roster.weekStartDate.toISOString()} - ${roster.weekEndDate.toISOString()}`);

  const rosterDates = getBulkRosterDates(input);
  console.log(`Processing ${rosterDates.length} roster dates`);

  for (const rosterDate of rosterDates) {
    console.log(`Validating date: ${rosterDate.toISOString()}`);
    ensureRosterDateWithinWeek(roster as any, rosterDate);
  }

  const assignmentRows = getBulkAssignmentRows(input);
  const employeeIds = assignmentRows.map((assignment) => assignment.employeeId);
  const uniqueEmployeeIds = Array.from(new Set(employeeIds));
  if (uniqueEmployeeIds.length !== employeeIds.length) {
    throw new ApiError(400, "Duplicate employees were selected.", "DUPLICATE_SELECTED_EMPLOYEES");
  }

  const employeeLookup = await ensureTaskManagerEmployees(uniqueEmployeeIds);
  await ensureDriver(input.driverId);
  await ensureCab(input.cabId);
  await ensureRoute(input.routeId);
  const shift = await ensureShift(input.shiftId);
  const serviceDateOffset = usesNextCalendarDayForEarlyMorningShift(shift.startTime);

  const existingAssignments = await RosterAssignment.find({
    rosterId: input.rosterId,
    rosterDate: { $in: rosterDates },
    employeeId: { $in: uniqueEmployeeIds },
  });
  if (existingAssignments.length > 0) {
    const employeeLabels = existingAssignments
      .map((assignment) => {
        const rosterDate = assignment.rosterDate.toISOString().slice(0, 10);
        const employee = employeeLookup.get(getIdString(assignment.employeeId));
        return `${employee?.empId ?? employee?.username ?? getIdString(assignment.employeeId)} (${rosterDate})`;
      })
      .join(", ");
    throw new ApiError(409, "One or more employees already have an assignment for this roster date.", "ROSTER_EMPLOYEE_ALREADY_ASSIGNED", {
      employees: employeeLabels,
    });
  }

  const initialState = deriveInitialTransportState(input.rosterStatus);
  const documents = rosterDates.flatMap((rosterDate) => {
    const basePickupDateTime = combineDateWithIstDate(rosterDate, input.pickupDateTime, serviceDateOffset);
    const sameDayDropDateTime = combineDateWithIstDate(rosterDate, input.dropDateTime, serviceDateOffset);
    const dropDateTime = sameDayDropDateTime.getTime() <= basePickupDateTime.getTime()
      ? combineDateWithIstDate(rosterDate, input.dropDateTime, serviceDateOffset + 1)
      : sameDayDropDateTime;

    return assignmentRows.map((assignmentRow) => {
      const sameDayStartDropDateTime = assignmentRow.startDropTime
        ? combineDateWithIstTime(rosterDate, assignmentRow.startDropTime, serviceDateOffset)
        : input.startDropDateTime
          ? combineDateWithIstDate(rosterDate, input.startDropDateTime, serviceDateOffset)
          : undefined;
      const startDropDateTime = sameDayStartDropDateTime && sameDayStartDropDateTime.getTime() <= dropDateTime.getTime()
        ? assignmentRow.startDropTime
          ? combineDateWithIstTime(rosterDate, assignmentRow.startDropTime, serviceDateOffset + 1)
          : combineDateWithIstDate(rosterDate, input.startDropDateTime!, serviceDateOffset + 1)
        : sameDayStartDropDateTime;

      const sameDayEndDropDateTime = assignmentRow.endDropTime
        ? combineDateWithIstTime(rosterDate, assignmentRow.endDropTime, serviceDateOffset)
        : input.endDropDateTime
          ? combineDateWithIstDate(rosterDate, input.endDropDateTime, serviceDateOffset)
          : undefined;
      const endDropDateTime = sameDayEndDropDateTime && startDropDateTime && sameDayEndDropDateTime.getTime() <= startDropDateTime.getTime()
        ? assignmentRow.endDropTime
          ? combineDateWithIstTime(rosterDate, assignmentRow.endDropTime, serviceDateOffset + 1)
          : combineDateWithIstDate(rosterDate, input.endDropDateTime!, serviceDateOffset + 1)
        : sameDayEndDropDateTime;

      return {
        rosterId: input.rosterId,
        rosterDate,
        employeeId: assignmentRow.employeeId,
        driverId: input.driverId,
        cabId: input.cabId,
        routeId: input.routeId,
        shiftId: input.shiftId,
        pickupLocation: assignmentRow.pickupLocation,
        shiftStartDateTime: input.shiftStartDateTime
          ? combineDateWithIstDate(rosterDate, input.shiftStartDateTime, serviceDateOffset)
          : (assignmentRow.pickupTime
            ? combineDateWithIstTime(rosterDate, assignmentRow.pickupTime, serviceDateOffset)
            : basePickupDateTime),
        shiftEndDateTime: input.shiftEndDateTime
          ? combineDateWithIstDate(rosterDate, input.shiftEndDateTime, serviceDateOffset + Number(dropDateTime.getTime() > sameDayDropDateTime.getTime()))
          : dropDateTime,
        pickupDateTime: assignmentRow.pickupTime
          ? combineDateWithIstTime(rosterDate, assignmentRow.pickupTime, serviceDateOffset)
          : basePickupDateTime,
        dropLocation: input.dropLocation.trim(),
        dropDateTime,
        startDropDateTime,
        endDropDateTime,
        rosterStatus: input.rosterStatus,
        originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
        ...initialState,
        transportInstructions: normalizeOptional(input.transportInstructions),
        status: input.status,
      };
    });
  });

  console.log(`Creating ${documents.length} assignment documents`);
  const created = await RosterAssignment.insertMany(documents, { ordered: true });

  await Promise.all(created.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
  if (roster.status === "PUBLISHED") {
    await Promise.all(created.map((assignment) => sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED")));
  }
  const populated = await RosterAssignment.find({ _id: { $in: created.map((assignment) => assignment._id) } })
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ pickupDateTime: 1 });

  console.log(`Successfully created ${populated.length} assignments`);
  console.log('===== createBulkRosterAssignments END =====');

  return {
    rosterAssignments: await serializeAssignments(populated as any[], employeeLookup),
    assignmentCount: populated.length,
  };
};

export const updateRosterAssignment = async (id: string, input: UpdateRosterAssignmentInput) => {
  const assignment = await RosterAssignment.findById(id);
  if (!assignment) {
    throw new ApiError(404, "Roster assignment not found.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }
  const roster = await ensureRoster(String(assignment.rosterId));

  const nextRosterDate = toRosterRangeDate(input.rosterDate ?? assignment.rosterDate);
  const nextEmployeeId = input.employeeId ?? assignment.employeeId.toString();
  const nextDriverId = input.driverId ?? assignment.driverId.toString();
  const nextCabId = input.cabId ?? assignment.cabId.toString();
  const nextRouteId = input.routeId ?? assignment.routeId.toString();
  const nextShiftId = input.shiftId ?? assignment.shiftId.toString();
  const oldValue = assignment.toObject();

  // Get the old group with converted ObjectIds
  const oldGroup = {
    rosterId: toObjectId(assignment.rosterId),
    rosterDate: assignment.rosterDate,
    shiftId: toObjectId(assignment.shiftId),
    driverId: toObjectId(assignment.driverId),
    cabId: toObjectId(assignment.cabId),
    routeId: toObjectId(assignment.routeId),
  };

  ensureRosterDateWithinWeek(roster as any, nextRosterDate);
  const employeeLookup = input.employeeId !== undefined && nextEmployeeId !== getIdString(assignment.employeeId)
    ? await ensureTaskManagerEmployees([nextEmployeeId])
    : await getTaskManagerEmployeesByIds([nextEmployeeId]);
  await ensureDriver(nextDriverId);
  await ensureCab(nextCabId);
  await ensureRoute(nextRouteId);
  await ensureShift(nextShiftId);

  if (input.rosterDate !== undefined) assignment.rosterDate = nextRosterDate;
  if (input.employeeId !== undefined) assignment.employeeId = nextEmployeeId as never;
  if (input.driverId !== undefined) assignment.driverId = nextDriverId as never;
  if (input.cabId !== undefined) assignment.cabId = nextCabId as never;
  if (input.routeId !== undefined) assignment.routeId = nextRouteId as never;
  if (input.shiftId !== undefined) assignment.shiftId = nextShiftId as never;
  if (input.pickupLocation !== undefined) assignment.pickupLocation = input.pickupLocation.trim();

  // Convert incoming Date objects (from frontend forms) to IST-anchored UTC strings
  if (input.shiftStartDateTime !== undefined) {
    assignment.shiftStartDateTime = combineDateWithIstDate(nextRosterDate, input.shiftStartDateTime);
  }
  if (input.shiftEndDateTime !== undefined) {
    assignment.shiftEndDateTime = combineDateWithIstDate(nextRosterDate, input.shiftEndDateTime, 1);
  }
  if (input.pickupDateTime !== undefined) {
    assignment.pickupDateTime = combineDateWithIstDate(nextRosterDate, input.pickupDateTime);
  }
  if (input.dropLocation !== undefined) assignment.dropLocation = input.dropLocation.trim();
  if (input.dropDateTime !== undefined) {
    assignment.dropDateTime = combineDateWithIstDate(nextRosterDate, input.dropDateTime, 1);
  }
  if (input.startDropDateTime !== undefined) {
    assignment.startDropDateTime = combineDateWithIstDate(nextRosterDate, input.startDropDateTime, 1);
  }
  if (input.endDropDateTime !== undefined) {
    assignment.endDropDateTime = combineDateWithIstDate(nextRosterDate, input.endDropDateTime, 1);
  }

  if (input.rosterStatus !== undefined && input.rosterStatus !== assignment.rosterStatus) {
    assignment.rosterStatus = input.rosterStatus;
    Object.assign(assignment, deriveInitialTransportState(input.rosterStatus));
  }
  if (input.originalRosterStatus !== undefined) assignment.originalRosterStatus = normalizeOptional(input.originalRosterStatus);
  if (input.transportInstructions !== undefined) assignment.transportInstructions = normalizeOptional(input.transportInstructions);
  if (input.status !== undefined) assignment.status = input.status;

  try {
    await assignment.save();
    const populated = await RosterAssignment.findById(id)
      .populate("driverId")
      .populate("cabId")
      .populate("routeId")
      .populate("shiftId")
      .populate("rosterId");
    await rebuildDailyTransportRecordForGroup(oldGroup);
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    if (roster?.status === "PUBLISHED") {
      await sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED");
    }
    await logAudit({ action: "ROSTER_ASSIGNMENT_UPDATED", entity: "RosterAssignment", entityId: assignment._id.toString(), oldValue, newValue: assignment.toObject() });
    return serializeAssignment(populated as any, employeeLookup);
  } catch (error) {
    const mappedError = mapDuplicateRosterError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const deleteRosterAssignment = async (id: string) => {
  const assignment = await RosterAssignment.findById(id);
  if (!assignment) {
    throw new ApiError(404, "Roster assignment not found.", "ROSTER_ASSIGNMENT_NOT_FOUND");
  }

  const oldValue = assignment.toObject();

  // Get the old group with converted ObjectIds
  const oldGroup = {
    rosterId: toObjectId(assignment.rosterId),
    rosterDate: assignment.rosterDate,
    shiftId: toObjectId(assignment.shiftId),
    driverId: toObjectId(assignment.driverId),
    cabId: toObjectId(assignment.cabId),
    routeId: toObjectId(assignment.routeId),
  };

  await ensureRoster(String(assignment.rosterId));
  await assignment.deleteOne();
  await rebuildDailyTransportRecordForGroup(oldGroup);
  await logAudit({ action: "ROSTER_ASSIGNMENT_DELETED", entity: "RosterAssignment", entityId: id, oldValue });
};

// ========== DASHBOARD FUNCTIONS ==========

export const getDriverDashboard = async (driverId: string, rosterDate: Date = new Date()) => {
  const selectedRosterDate = toRosterRangeDate(rosterDate);
  const publishedRosters = await WeeklyRoster.find({
    status: "PUBLISHED",
    weekStartDate: { $lte: selectedRosterDate },
    weekEndDate: { $gte: selectedRosterDate },
  }).select("_id");
  let assignments = await RosterAssignment.find({
    driverId,
    rosterDate: selectedRosterDate,
    rosterId: { $in: publishedRosters.map((roster) => roster._id) },
    status: "ASSIGNED",
  })
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ rosterDate: 1, pickupDateTime: 1 });

  assignments = assignments.filter((assignment) => (assignment.rosterId as any)?.status === "PUBLISHED");

  const assignmentIds = assignments.map((assignment) => assignment._id.toString());
  // Legacy OTP status lookups are paused while QR scans determine stage completion.
  const employeeIds = Array.from(new Set(assignments.map((assignment) => getIdString(assignment.employeeId)).filter(Boolean)));
  const [assignmentRequests, employeeRequests] = await Promise.all([
    assignmentIds.length
      ? TransportRequest.find({
        assignmentId: { $in: assignmentIds },
        requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
      }).sort({ createdAt: -1, updatedAt: -1 })
      : [],
    employeeIds.length
      ? TransportRequest.find({
        employeeId: { $in: employeeIds },
        requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
      }).sort({ createdAt: -1, updatedAt: -1 })
      : [],
  ]);
  const requestById = new Map<string, (typeof assignmentRequests)[number]>();
  [...assignmentRequests, ...employeeRequests].forEach((request) => {
    const id = request._id.toString();
    if (!requestById.has(id)) requestById.set(id, request);
  });
  const requests = Array.from(requestById.values()).sort((left, right) => {
    const leftTime = new Date(left.updatedAt ?? left.createdAt ?? 0).getTime();
    const rightTime = new Date(right.updatedAt ?? right.createdAt ?? 0).getTime();
    return leftTime - rightTime;
  });
  const requestLookup = new Map<string, SerializedTransportRequest>();
  requests.forEach((request) => {
    const serialized = {
      id: request._id.toString(),
      requestType: request.requestType,
      status: request.status,
      reason: request.reason,
      comment: request.comment,
      reviewComment: request.reviewComment,
      reviewedAt: request.reviewedAt,
      reviewedBy: request.reviewedBy?.toString(),
      employeeId: request.employeeId?.toString(),
      rosterDate: request.rosterDate,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
    const assignmentKey = requestLookupKey.assignment(request.assignmentId.toString());
    if (!requestLookup.has(assignmentKey)) {
      requestLookup.set(assignmentKey, serialized);
    }
  });

  assignments.forEach((assignment) => {
    const request = resolveTransportRequest(requestLookup, assignment._id.toString(), getIdString(assignment.employeeId), assignment.rosterDate);
    if (!request || request.status !== "APPROVED") return;
    if (request.requestType === "CAB_REASSIGNMENT") {
      (assignment as any).transportStatus = "CAB_ARRANGED";
      (assignment as any).exceptionReason = request.reviewComment ?? "Cab reassignment approved";
      (assignment as any).exceptionComment = request.reviewComment;
      return;
    }
    if (request.requestType === "PICKUP_DISCONTINUATION") {
      (assignment as any).transportStatus = "L";
      (assignment as any).exceptionReason = request.reviewComment ?? "Pickup discontinuation approved";
      (assignment as any).exceptionComment = request.reviewComment;
    }
  });

  // WO/leave rows are not part of a driver's regular roster. Keep them visible
  // only after their existing cab-reassignment request has been approved.
  // This deliberately leaves the reassignment workflow itself unchanged.
  const driverDashboardAssignments = assignments.filter((assignment) => {
    const request = resolveTransportRequest(
      requestLookup,
      assignment._id.toString(),
      getIdString(assignment.employeeId),
      assignment.rosterDate,
    );

    // Once a pickup cancellation is approved, this employee must no longer
    // appear in the driver's cab group.
    if (request?.status === "APPROVED" && request.requestType === "PICKUP_DISCONTINUATION") {
      return false;
    }

    const isWeekOffOrLeave = ["WO", "FWO", "L", "UL", "LWP", "BL"].includes(assignment.rosterStatus);
    if (!isWeekOffOrLeave) return true;

    return request?.status === "APPROVED" && request.requestType === "CAB_REASSIGNMENT";
  });

  const groups = groupAssignmentsForDashboard(
    await serializeAssignments(driverDashboardAssignments as any[]),
    requestLookup,
  );
  return enrichGroupsWithTripStatus(groups, driverId);
};

export const getEmployeeDashboard = async (employeeIdentifiers: string[], rosterDate?: Date) => {
  const employee = await getTaskManagerEmployeeByIdentifiers(employeeIdentifiers);

  const { weekStart, weekEnd } = getWeekRange(rosterDate ?? new Date());
  const publishedRosters = await WeeklyRoster.find({
    status: "PUBLISHED",
    weekStartDate: { $lte: weekEnd },
    weekEndDate: { $gte: weekStart },
  }).select("_id");
  const filter: Record<string, unknown> = {
    employeeId: employee.id,
    status: "ASSIGNED",
    rosterDate: { $gte: weekStart, $lte: weekEnd },
    rosterId: { $in: publishedRosters.map((roster) => roster._id) },
  };

  let assignments = await RosterAssignment.find(filter)
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ rosterDate: 1, pickupDateTime: 1 });

  assignments = assignments.filter((assignment) => (assignment.rosterId as any)?.status === "PUBLISHED");

  const assignmentIds = assignments.map((assignment) => assignment._id.toString());
  const [assignmentRequests, employeeRequests] = await Promise.all([
    assignmentIds.length
      ? TransportRequest.find({
        assignmentId: { $in: assignmentIds },
        requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
      }).sort({ createdAt: -1, updatedAt: -1 })
      : [],
    TransportRequest.find({
      employeeId: employee._id,
      rosterDate: { $gte: weekStart, $lte: weekEnd },
      requestType: { $in: ["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"] },
    }).sort({ createdAt: -1, updatedAt: -1 }),
  ]);
  const requestById = new Map<string, (typeof assignmentRequests)[number]>();
  [...assignmentRequests, ...employeeRequests].forEach((request) => {
    const id = request._id.toString();
    if (!requestById.has(id)) requestById.set(id, request);
  });
  const requests = Array.from(requestById.values()).sort((left, right) => {
    const leftTime = new Date(left.updatedAt ?? left.createdAt ?? 0).getTime();
    const rightTime = new Date(right.updatedAt ?? right.createdAt ?? 0).getTime();
    return leftTime - rightTime;
  });
  const requestLookup = new Map<string, SerializedTransportRequest>();
  requests.forEach((request) => {
    const serialized = {
      id: request._id.toString(),
      requestType: request.requestType,
      status: request.status,
      reason: request.reason,
      comment: request.comment,
      reviewComment: request.reviewComment,
      reviewedAt: request.reviewedAt,
      reviewedBy: request.reviewedBy?.toString(),
      employeeId: request.employeeId?.toString(),
      rosterDate: request.rosterDate,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
    const assignmentKey = requestLookupKey.assignment(request.assignmentId.toString());
    if (!requestLookup.has(assignmentKey)) {
      requestLookup.set(assignmentKey, serialized);
    }
  });

  return groupAssignmentsForDashboard(
    await serializeAssignments(assignments as any[]),
    requestLookup,
  );
};

export const getEmployeeLiveDriverLocations = async (employeeIdentifiers: string[], rosterDate: Date) => {
  const employee = await getTaskManagerEmployeeByIdentifiers(employeeIdentifiers);
  const assignments = await RosterAssignment.find({
    employeeId: employee.id,
    rosterDate: toRosterRangeDate(rosterDate),
    status: "ASSIGNED",
  })
    .populate("driverId")
    .populate("cabId")
    .populate("rosterId")
    .sort({ pickupDateTime: 1 });

  const publishedAssignments = assignments.filter((assignment) => (assignment.rosterId as any)?.status === "PUBLISHED");
  if (!publishedAssignments.length) return [];
  const activeTrips = await TripRecord.find({
    rosterDate: toRosterRangeDate(rosterDate),
    driverId: { $in: [...new Set(publishedAssignments.map((assignment) => getIdString(assignment.driverId)))] },
    status: "IN_PROGRESS",
  }).lean();
  const activeTripByKey = new Map(activeTrips.map((trip) => [[
    getIdString(trip.driverId), getIdString(trip.cabId), getIdString(trip.routeId), getIdString(trip.shiftId), trip.tripType,
  ].join("|"), trip]));
  if (!activeTrips.length) return [];
  const pointRows = await TripLocationPoint.find({ tripId: { $in: activeTrips.map((trip) => trip._id) }, expiresAt: { $gt: new Date() } })
    .sort({ recordedAt: 1, _id: 1 })
    .lean();
  const pointsByTrip = new Map<string, typeof pointRows>();
  pointRows.forEach((point) => {
    const tripId = getIdString(point.tripId);
    const list = pointsByTrip.get(tripId) ?? [];
    list.push(point);
    pointsByTrip.set(tripId, list);
  });
  return publishedAssignments.flatMap((assignment) => {
    const driver = assignment.driverId as any;
    const cab = assignment.cabId as any;
    const trip = (["PICKUP", "DROP"] as const)
      .map((tripType) => activeTripByKey.get([
        getIdString(assignment.driverId), getIdString(assignment.cabId), getIdString(assignment.routeId), getIdString(assignment.shiftId), tripType,
      ].join("|")))
      .find(Boolean);
    if (!trip) return [];
    return [{
      assignmentId: assignment._id.toString(),
      tripId: String(trip._id),
      rosterDate: assignment.rosterDate,
      tripType: trip.tripType,
      tripStatus: trip.status,
      driver: { name: driver?.name ?? "Driver" },
      cab: { cabNumber: cab?.cabNumber ?? "" },
      points: (pointsByTrip.get(String(trip._id)) ?? []).map((point) => ({
        id: String(point._id),
        latitude: point.latitude,
        longitude: point.longitude,
        accuracy: point.accuracy,
        recordedAt: point.recordedAt,
        pointType: point.pointType,
        stage: point.stage,
        employeeName: point.employeeName,
      })),
    }];
  });
};

export const getManagerSummary = async (rosterDate: Date = new Date()) => {
  const key = toDateKey(rosterDate);
  const assignments = await RosterAssignment.find({
    rosterDate: toRosterRangeDate(rosterDate),
    status: "ASSIGNED",
  })
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId");

  const publishedAssignments = assignments.filter((assignment) => {
    const roster = assignment.rosterId as any;
    return roster?.status === "PUBLISHED";
  });

  const active = await serializeAssignments(publishedAssignments as any[]);
  const uniqueDrivers = new Set(active.map((assignment) => String(assignment.driverId)));
  const uniqueCabs = new Set(active.map((assignment) => String(assignment.cabId)));
  const uniqueRoutes = new Set(active.map((assignment) => String(assignment.routeId)));
  const statusCounts = active.reduce<Record<string, number>>((counts, assignment) => {
    const status = String(assignment.transportStatus ?? assignment.rosterStatus ?? "UNKNOWN");
    counts[status] = (counts[status] ?? 0) + 1;
    return counts;
  }, {});

  const groups = groupAssignmentsByCabDriverRouteShift(active);

  return {
    rosterDate: key,
    totalEmployeesAssigned: active.length,
    driversAssigned: uniqueDrivers.size,
    cabsUsed: uniqueCabs.size,
    routes: uniqueRoutes.size,
    statusCounts,
    groups,
  };
};

// ========== HELPER FUNCTIONS ==========

const groupAssignmentsByCabDriverRouteShift = (assignments: Array<ReturnType<typeof serializeAssignment>>) => {
  const grouped = new Map<string, any>();

  assignments.forEach((assignment) => {
    const key = [
      assignment.rosterDate instanceof Date ? assignment.rosterDate.toISOString().slice(0, 10) : String(assignment.rosterDate),
      assignment.shiftId,
      assignment.cabId,
      assignment.routeId,
      assignment.driverId,
    ].join("|");

    const existing =
      grouped.get(key) ??
      {
        rosterDate: assignment.rosterDate,
        shiftId: assignment.shiftId,
        cabId: assignment.cabId,
        routeId: assignment.routeId,
        driverId: assignment.driverId,
        driver: assignment.driver,
        cab: assignment.cab,
        route: assignment.route,
        shift: assignment.shift,
        employees: [],
      };
    existing.employees.push({
      id: assignment.id,
      employee: assignment.employee,
      pickupLocation: assignment.pickupLocation,
      pickupDateTime: assignment.pickupDateTime,
      dropLocation: assignment.dropLocation,
      dropDateTime: assignment.dropDateTime,
      startDropDateTime: assignment.startDropDateTime,
      endDropDateTime: assignment.endDropDateTime,
      status: assignment.status,
      transportInstructions: assignment.transportInstructions,
      rosterStatus: assignment.rosterStatus,
      originalRosterStatus: assignment.originalRosterStatus,
      rosterStatusImported: assignment.rosterStatusImported,
      transportStatus: assignment.transportStatus,
      pickupStatus: assignment.pickupStatus,
      dropStatus: assignment.dropStatus,
      pickupOtpStatus: assignment.pickupOtpStatus,
      dropOtpStatus: assignment.dropOtpStatus,
      endPickupOtpStatus: assignment.endPickupOtpStatus,
      endDropOtpStatus: assignment.endDropOtpStatus,
      endPickupLocation: assignment.endPickupLocation,
      endDropLocation: assignment.endDropLocation,
      startPickupLocation: assignment.startPickupLocation,
      startDropLocation: assignment.startDropLocation,
      liveDriverLocation: assignment.liveDriverLocation,
      liveTrackingStage: assignment.liveTrackingStage,
      calledInformed: assignment.calledInformed,
      exceptionReason: assignment.exceptionReason,
      exceptionComment: assignment.exceptionComment,
      pickupTimestamp: assignment.pickupTimestamp,
      dropTimestamp: assignment.dropTimestamp,
      ncnsTimestamp: assignment.ncnsTimestamp,
    });
    grouped.set(key, existing);
  });

  return Array.from(grouped.values());
};

const groupAssignmentsForDashboard = (
  assignments: Array<ReturnType<typeof serializeAssignment>>,
  requestLookup?: Map<string, SerializedTransportRequest>,
) => {
  const grouped = new Map<string, any>();
  assignments.forEach((assignment) => {
    const rosterDateKey = assignment.rosterDate instanceof Date ? assignment.rosterDate.toISOString().slice(0, 10) : String(assignment.rosterDate);
    const key = [rosterDateKey, assignment.shiftId, assignment.cabId, assignment.routeId].join("|");
    const existing =
      grouped.get(key) ??
      {
        rosterDate: assignment.rosterDate,
        shiftId: assignment.shiftId,
        cabId: assignment.cabId,
        routeId: assignment.routeId,
        cab: assignment.cab,
        route: assignment.route,
        shift: assignment.shift,
        driver: assignment.driver,
        driverId: assignment.driverId,
        pickupTripStatus: "NOT_STARTED",
        dropTripStatus: "NOT_STARTED",
        employees: [],
      };
    const resolvedRequest = resolveTransportRequest(requestLookup, assignment.id, assignment.employeeId, assignment.rosterDate);
    const request = resolvedRequest && toDateKey(new Date(resolvedRequest.rosterDate ?? 0)) === toDateKey(new Date(assignment.rosterDate)) ? resolvedRequest : undefined;
    if (resolvedRequest) {
      console.log("[ROSTER_SERVICE] Dashboard request scope", {
        assignmentId: assignment.id,
        assignmentDate: new Date(assignment.rosterDate).toISOString(),
        requestId: resolvedRequest.id,
        requestStatus: resolvedRequest.status,
        requestType: resolvedRequest.requestType,
        requestDate: resolvedRequest.rosterDate?.toISOString(),
        dateMatched: Boolean(request),
      });
    }
    const derivedTransportStatus =
      request?.status === "APPROVED" && request.requestType === "CAB_REASSIGNMENT"
        ? "CAB_ARRANGED"
        : request?.status === "APPROVED" && request.requestType === "PICKUP_DISCONTINUATION"
          ? "L"
          : assignment.transportStatus;
    existing.employees.push({
      id: assignment.id,
      employee: assignment.employee,
      transportRequestId: request?.id,
      transportRequestType: request?.requestType,
      transportRequestStatus: request?.status,
      transportRequestReason: request?.reason,
      transportRequestComment: request?.comment,
      transportRequestReviewComment: request?.reviewComment,
      transportRequestReviewedAt: request?.reviewedAt,
      pickupLocation: assignment.pickupLocation,
      pickupDateTime: assignment.pickupDateTime,
      dropLocation: assignment.dropLocation,
      dropDateTime: assignment.dropDateTime,
      startDropDateTime: assignment.startDropDateTime,
      endDropDateTime: assignment.endDropDateTime,
      status: assignment.status,
      transportInstructions: assignment.transportInstructions,
      rosterStatus: assignment.rosterStatus,
      originalRosterStatus: assignment.originalRosterStatus,
      rosterStatusImported: assignment.rosterStatusImported,
      transportStatus: derivedTransportStatus,
      pickupStatus: assignment.pickupStatus,
      dropStatus: assignment.dropStatus,
      pickupOtpStatus: assignment.pickupOtpStatus,
      dropOtpStatus: assignment.dropOtpStatus,
      endPickupOtpStatus: assignment.endPickupOtpStatus,
      endDropOtpStatus: assignment.endDropOtpStatus,
      endPickupLocation: assignment.endPickupLocation,
      endDropLocation: assignment.endDropLocation,
      startPickupLocation: assignment.startPickupLocation,
      startDropLocation: assignment.startDropLocation,
      calledInformed: assignment.calledInformed,
      exceptionReason: assignment.exceptionReason,
      exceptionComment: assignment.exceptionComment,
      pickupTimestamp: assignment.pickupTimestamp,
      dropTimestamp: assignment.dropTimestamp,
      ncnsTimestamp: assignment.ncnsTimestamp,
    });
    grouped.set(key, existing);
  });
  return Array.from(grouped.values()).sort((left, right) => {
    const leftDate = new Date(left.rosterDate).getTime();
    const rightDate = new Date(right.rosterDate).getTime();
    return leftDate - rightDate;
  });
};

const enrichGroupsWithTripStatus = async (groups: any[], driverId: string) => {
  if (groups.length === 0) return groups;
  const trips = await TripRecord.find({
    driverId,
    rosterDate: { $in: groups.map((group) => toRosterRangeDate(new Date(group.rosterDate))) },
  });
  const tripByGroup = new Map<string, string>();
  trips.forEach((trip) => {
    const key = [
      trip.rosterDate.toISOString().slice(0, 10),
      getIdString(trip.shiftId),
      getIdString(trip.cabId),
      getIdString(trip.routeId),
      trip.tripType,
    ].join("|");
    tripByGroup.set(key, trip.status);
  });

  return groups.map((group) => {
    const rosterDateKey = new Date(group.rosterDate).toISOString().slice(0, 10);
    const pickupKey = [rosterDateKey, group.shiftId, group.cabId, group.routeId, "PICKUP"].join("|");
    const dropKey = [rosterDateKey, group.shiftId, group.cabId, group.routeId, "DROP"].join("|");
    return {
      ...group,
      pickupTripStatus: tripByGroup.get(pickupKey) ?? "NOT_STARTED",
      dropTripStatus: tripByGroup.get(dropKey) ?? "NOT_STARTED",
    };
  });
};
