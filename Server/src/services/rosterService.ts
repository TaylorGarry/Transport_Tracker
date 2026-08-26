// import { Cab } from "../models/Cab";
// import { Employee } from "../models/Employee";
// import { RosterAssignment } from "../models/RosterAssignment";
// import { Shift } from "../models/Shift";
// import { TripRecord } from "../models/TripRecord";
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

// type SerializedEntity = Record<string, unknown> & { id?: string };

// const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

// const formatDateOnly = (value: Date): string => value.toISOString().slice(0, 10);

// const toDateKey = (value: Date): string => formatDateOnly(new Date(value));

// const getIdString = (value: unknown): string => {
//   if (isRecord(value) && "_id" in value) {
//     return String((value as { _id: { toString(): string } })._id);
//   }
//   return String(value);
// };

// const serializeUser = (value: unknown): AuthUser | unknown => {
//   if (isRecord(value) && typeof value.toAuthUser === "function") {
//     return value.toAuthUser();
//   }
//   return value;
// };

// const serializeEmployee = (value: unknown): unknown => {
//   if (isRecord(value) && typeof value.toEmployee === "function") {
//     return value.toEmployee();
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

// const serializeAssignment = (assignment: {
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
//   rosterStatus?: string;
//   originalRosterStatus?: string;
//   transportStatus?: string;
//   exceptionReason?: string;
//   exceptionComment?: string;
//   pickupStatus?: string;
//   dropStatus?: string;
//   pickupOtpStatus?: string;
//   dropOtpStatus?: string;
//   calledInformed?: boolean;
//   calledInformedAt?: Date;
//   pickupTimestamp?: Date;
//   dropTimestamp?: Date;
//   ncnsTimestamp?: Date;
//   pickupLocationData?: unknown;
//   dropLocationData?: unknown;
//   transportInstructions?: string;
//   status: string;
//   createdAt?: Date;
//   updatedAt?: Date;
//   roster?: unknown;
// }) => ({
//   id: assignment._id.toString(),
//   rosterId: getIdString(assignment.rosterId),
//   rosterDate: assignment.rosterDate,
//   employeeId: getIdString(assignment.employeeId),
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
//   rosterStatus: assignment.rosterStatus ?? "P",
//   originalRosterStatus: assignment.originalRosterStatus,
//   transportStatus: assignment.transportStatus ?? "PENDING",
//   exceptionReason: assignment.exceptionReason,
//   exceptionComment: assignment.exceptionComment,
//   pickupStatus: assignment.pickupStatus ?? "NOT_STARTED",
//   dropStatus: assignment.dropStatus ?? "NOT_STARTED",
//   pickupOtpStatus: assignment.pickupOtpStatus ?? "NOT_GENERATED",
//   dropOtpStatus: assignment.dropOtpStatus ?? "NOT_GENERATED",
//   calledInformed: assignment.calledInformed ?? false,
//   calledInformedAt: assignment.calledInformedAt,
//   pickupTimestamp: assignment.pickupTimestamp,
//   dropTimestamp: assignment.dropTimestamp,
//   ncnsTimestamp: assignment.ncnsTimestamp,
//   pickupLocationData: assignment.pickupLocationData,
//   dropLocationData: assignment.dropLocationData,
//   transportInstructions: assignment.transportInstructions,
//   status: assignment.status,
//   createdAt: assignment.createdAt,
//   updatedAt: assignment.updatedAt,
//   employee: serializeEmployee(assignment.employeeId),
//   driver: serializeUser(assignment.driverId),
//   cab: serializeCab(assignment.cabId),
//   route: serializeRoute(assignment.routeId),
//   shift: serializeShift(assignment.shiftId),
//   roster: isRecord(assignment.roster) ? serializeRoster(assignment.roster) : assignment.roster,
// });

// const populateRosterAssignments = () =>
//   RosterAssignment.find()
//     .populate("employeeId")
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

// const parseDateKey = (value: Date | string): string => formatDateOnly(new Date(value));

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

// const ensureEmployee = async (employeeId: string) => {
//   const employee = await Employee.findById(employeeId);
//   if (!employee) {
//     throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
//   }
//   if (!employee.isActive) {
//     throw new ApiError(400, "Inactive employees cannot be assigned.", "EMPLOYEE_INACTIVE");
//   }
//   return employee;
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

// const countCabAssignments = async (cabId: string, rosterDate: Date, shiftId: string, ignoreAssignmentId?: string) => {
//   const query: Record<string, unknown> = {
//     cabId,
//     rosterDate,
//     shiftId,
//     status: "ASSIGNED",
//   };
//   if (ignoreAssignmentId) {
//     query._id = { $ne: ignoreAssignmentId };
//   }
//   return RosterAssignment.countDocuments(query);
// };

// const validateCabCapacity = async (cabId: string, rosterDate: Date, shiftId: string, ignoreAssignmentId?: string) => {
//   const cab = await ensureCab(cabId);
//   const assignedCount = await countCabAssignments(cabId, rosterDate, shiftId, ignoreAssignmentId);
//   if (assignedCount >= cab.capacity) {
//     throw new ApiError(
//       400,
//       "This cab has reached its maximum capacity.",
//       "CAB_CAPACITY_EXCEEDED",
//       { cabId, rosterDate, shiftId, capacity: cab.capacity, assignedCount },
//     );
//   }
// };

// const validateCabCapacityForBulk = async (cabId: string, rosterDate: Date, shiftId: string, newAssignmentCount: number) => {
//   const cab = await ensureCab(cabId);
//   const assignedCount = await countCabAssignments(cabId, rosterDate, shiftId);
//   if (assignedCount + newAssignmentCount > cab.capacity) {
//     throw new ApiError(
//       400,
//       "This cab has reached its maximum capacity.",
//       "CAB_CAPACITY_EXCEEDED",
//       { cabId, rosterDate, shiftId, capacity: cab.capacity, assignedCount, requestedCount: newAssignmentCount },
//     );
//   }
// };

// const getBulkAssignmentRows = (input: BulkRosterAssignmentInput) => {
//   if (input.employeeAssignments?.length) {
//     return input.employeeAssignments.map((assignment) => ({
//       employeeId: assignment.employeeId,
//       pickupLocation: assignment.pickupLocation.trim(),
//     }));
//   }

//   return (input.employeeIds ?? []).map((employeeId) => ({
//     employeeId,
//     pickupLocation: input.pickupLocation?.trim() ?? "",
//   }));
// };

// const getBulkRosterDates = (input: BulkRosterAssignmentInput): Date[] => {
//   const dates = input.rosterDates?.length ? input.rosterDates : input.rosterDate ? [input.rosterDate] : [];
//   const uniqueDateKeys = Array.from(new Set(dates.map((date) => formatDateOnly(toRosterRangeDate(date)))));
//   return uniqueDateKeys.map((dateKey) => toRosterRangeDate(new Date(`${dateKey}T00:00:00.000Z`)));
// };

// const combineDateWithTime = (date: Date, timeSource: Date, bumpToNextDay = false): Date => {
//   const combined = new Date(date);
//   combined.setHours(timeSource.getHours(), timeSource.getMinutes(), timeSource.getSeconds(), timeSource.getMilliseconds());
//   if (bumpToNextDay) {
//     combined.setDate(combined.getDate() + 1);
//   }
//   return combined;
// };

// const getDailyTransportGroup = (assignment: {
//   rosterId: unknown;
//   rosterDate: Date;
//   shiftId: unknown;
//   driverId: unknown;
//   cabId: unknown;
//   routeId: unknown;
// }) => ({
//   rosterId: assignment.rosterId,
//   rosterDate: assignment.rosterDate,
//   shiftId: assignment.shiftId,
//   driverId: assignment.driverId,
//   cabId: assignment.cabId,
//   routeId: assignment.routeId,
// });

// const toRosterRangeDate = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());

// const ensureRosterDateWithinWeek = (roster: { weekStartDate: Date; weekEndDate: Date }, rosterDate: Date) => {
//   const date = toRosterRangeDate(rosterDate).getTime();
//   const start = toRosterRangeDate(roster.weekStartDate).getTime();
//   const end = toRosterRangeDate(roster.weekEndDate).getTime();
//   if (date < start || date > end) {
//     throw new ApiError(400, "Roster date must fall within the selected roster week.", "INVALID_ROSTER_DATE");
//   }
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
//         .populate("employeeId")
//         .populate("driverId")
//         .populate("cabId")
//         .populate("routeId")
//         .populate("shiftId")
//         .sort({ pickupDateTime: 1 })
//     : [];

//   const assignmentsByRoster = new Map<string, unknown[]>();
//   assignments.forEach((assignment) => {
//     const rosterId = getIdString(assignment.rosterId);
//     const list = assignmentsByRoster.get(rosterId) ?? [];
//     list.push(serializeAssignment(assignment as any));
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
//     .populate("employeeId")
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .sort({ pickupDateTime: 1 });
//   return {
//     roster: {
//       ...serializeRoster(roster),
//       assignments: assignments.map((assignment) => serializeAssignment(assignment as any)),
//     },
//   };
// };

// export const createRoster = async (input: CreateRosterInput, createdBy: string) => {
//   const weekStartDate = toRosterRangeDate(input.weekStartDate);
//   const weekEndDate = toRosterRangeDate(input.weekEndDate);
//   if (weekEndDate.getTime() < weekStartDate.getTime()) {
//     throw new ApiError(400, "Week end date must be on or after the start date.", "INVALID_ROSTER_WEEK");
//   }

//   const roster = await WeeklyRoster.create({
//     weekStartDate,
//     weekEndDate,
//     status: "DRAFT",
//     createdBy,
//   });
//   return serializeRoster(roster);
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

//   const byCabShiftDate = new Map<string, number>();
//   for (const assignment of assignments) {
//     if (assignment.status !== "ASSIGNED") {
//       continue;
//     }
//     await ensureEmployee(getIdString(assignment.employeeId));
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

//     const key = `${getIdString(assignment.cabId)}|${parseDateKey(assignment.rosterDate)}|${getIdString(assignment.shiftId)}`;
//     const current = byCabShiftDate.get(key) ?? 0;
//     byCabShiftDate.set(key, current + 1);
//     const cab = await Cab.findById(getIdString(assignment.cabId));
//     if (cab && byCabShiftDate.get(key)! > cab.capacity) {
//       throw new ApiError(
//         400,
//         "This cab has reached its maximum capacity.",
//         "CAB_CAPACITY_EXCEEDED",
//         { cabId: getIdString(assignment.cabId), rosterDate: assignment.rosterDate, shiftId: getIdString(assignment.shiftId), capacity: cab.capacity },
//       );
//     }
//   }
// };

// export const publishRoster = async (id: string, actor?: AuthUser, ip?: string) => {
//   const roster = await ensureDraftRoster(id);
//   await validateRosterAssignmentsForPublish(id);
//   roster.status = "PUBLISHED";
//   await roster.save();
//   const assignments = await RosterAssignment.find({ rosterId: id, status: "ASSIGNED" });
//   await Promise.all(assignments.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
//   await logAudit({ actor, action: "ROSTER_PUBLISHED", entity: "WeeklyRoster", entityId: roster._id.toString(), ip });
//   await sendRosterEmails(id, "ROSTER_PUBLISHED");
//   return serializeRoster(roster);
// };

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

//   const skip = (query.page - 1) * query.limit;
//   const [items, total] = await Promise.all([
//     RosterAssignment.find(rosterFilter)
//       .populate("employeeId")
//       .populate("driverId")
//       .populate("cabId")
//       .populate("routeId")
//       .populate("shiftId")
//       .populate("rosterId")
//       .sort({ rosterDate: 1, pickupDateTime: 1 })
//       .skip(skip)
//       .limit(query.limit),
//     RosterAssignment.countDocuments(rosterFilter),
//   ]);

//   const normalizedSearch = query.search?.trim().toLowerCase();
//   const filteredItems = normalizedSearch
//     ? items.filter((assignment) => {
//         const employee = serializeEmployee((assignment as any).employeeId) as { name?: string; employeeId?: string } | undefined;
//         const driver = serializeUser((assignment as any).driverId) as { name?: string; email?: string; vehicleNumber?: string } | undefined;
//         const cab = serializeCab((assignment as any).cabId) as { cabNumber?: string; registrationNumber?: string } | undefined;
//         const route = serializeRoute((assignment as any).routeId) as { routeName?: string; routeCode?: string } | undefined;
//         const shift = serializeShift((assignment as any).shiftId) as { shiftName?: string; shiftCode?: string } | undefined;
//         return (
//           employee?.name?.toLowerCase().includes(normalizedSearch) ||
//           employee?.employeeId?.toLowerCase().includes(normalizedSearch) ||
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

//   return {
//     items: filteredItems.map((assignment) => serializeAssignment(assignment as any)),
//     pagination: {
//       page: query.page,
//       limit: query.limit,
//       total,
//       pages: Math.ceil(total / query.limit),
//     },
//   };
// };

// export const createRosterAssignment = async (input: CreateRosterAssignmentInput) => {
//   const roster = await ensureRoster(input.rosterId);
//   ensureRosterDateWithinWeek(roster as any, input.rosterDate);
//   await ensureEmployee(input.employeeId);
//   await ensureDriver(input.driverId);
//   await ensureCab(input.cabId);
//   await ensureRoute(input.routeId);
//   await ensureShift(input.shiftId);
//   await validateCabCapacity(input.cabId, toRosterRangeDate(input.rosterDate), input.shiftId);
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
//       rosterStatus: input.rosterStatus,
//       originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
//       ...initialState,
//       transportInstructions: normalizeOptional(input.transportInstructions),
//       status: input.status,
//     });
//     const populated = await RosterAssignment.findById(assignment._id)
//       .populate("employeeId")
//       .populate("driverId")
//       .populate("cabId")
//       .populate("routeId")
//       .populate("shiftId")
//       .populate("rosterId");
//     await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
//     if (roster.status === "PUBLISHED") {
//       await sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED");
//     }
//     return serializeAssignment(populated as any);
//   } catch (error) {
//     const mappedError = mapDuplicateRosterError(error);
//     if (mappedError) throw mappedError;
//     throw error;
//   }
// };

// export const createBulkRosterAssignments = async (input: BulkRosterAssignmentInput) => {
//   const roster = await ensureRoster(input.rosterId);
//   const rosterDates = getBulkRosterDates(input);
//   rosterDates.forEach((rosterDate) => ensureRosterDateWithinWeek(roster as any, rosterDate));

//   const assignmentRows = getBulkAssignmentRows(input);
//   const employeeIds = assignmentRows.map((assignment) => assignment.employeeId);
//   const uniqueEmployeeIds = Array.from(new Set(employeeIds));
//   if (uniqueEmployeeIds.length !== employeeIds.length) {
//     throw new ApiError(400, "Duplicate employees were selected.", "DUPLICATE_SELECTED_EMPLOYEES");
//   }

//   await Promise.all(uniqueEmployeeIds.map((employeeId) => ensureEmployee(employeeId)));
//   await ensureDriver(input.driverId);
//   await ensureCab(input.cabId);
//   await ensureRoute(input.routeId);
//   await ensureShift(input.shiftId);
//   await Promise.all(
//     rosterDates.map((rosterDate) => validateCabCapacityForBulk(input.cabId, rosterDate, input.shiftId, assignmentRows.length)),
//   );

//   const existingAssignments = await RosterAssignment.find({
//     rosterId: input.rosterId,
//     rosterDate: { $in: rosterDates },
//     employeeId: { $in: uniqueEmployeeIds },
//   }).populate("employeeId");
//   if (existingAssignments.length > 0) {
//     const employeeLabels = existingAssignments
//       .map((assignment) => {
//         const employee = assignment.employeeId as any;
//         const rosterDate = assignment.rosterDate.toISOString().slice(0, 10);
//         return `${employee?.employeeId ?? getIdString(assignment.employeeId)} (${rosterDate})`;
//       })
//       .join(", ");
//     throw new ApiError(409, "One or more employees already have an assignment for this roster date.", "ROSTER_EMPLOYEE_ALREADY_ASSIGNED", {
//       employees: employeeLabels,
//     });
//   }

//   const initialState = deriveInitialTransportState(input.rosterStatus);
//   const documents = rosterDates.flatMap((rosterDate) => {
//     const pickupDateTime = combineDateWithTime(rosterDate, input.pickupDateTime);
//     const sameDayDropDateTime = combineDateWithTime(rosterDate, input.dropDateTime);
//     const dropDateTime = sameDayDropDateTime.getTime() <= pickupDateTime.getTime()
//       ? combineDateWithTime(rosterDate, input.dropDateTime, true)
//       : sameDayDropDateTime;

//     return assignmentRows.map((assignmentRow) => ({
//       rosterId: input.rosterId,
//       rosterDate,
//       employeeId: assignmentRow.employeeId,
//       driverId: input.driverId,
//       cabId: input.cabId,
//       routeId: input.routeId,
//       shiftId: input.shiftId,
//       pickupLocation: assignmentRow.pickupLocation,
//       shiftStartDateTime: input.shiftStartDateTime ? combineDateWithTime(rosterDate, input.shiftStartDateTime) : pickupDateTime,
//       shiftEndDateTime: input.shiftEndDateTime ? combineDateWithTime(rosterDate, input.shiftEndDateTime, dropDateTime.getDate() !== rosterDate.getDate()) : dropDateTime,
//       pickupDateTime,
//       dropLocation: input.dropLocation.trim(),
//       dropDateTime,
//       rosterStatus: input.rosterStatus,
//       originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
//       ...initialState,
//       transportInstructions: normalizeOptional(input.transportInstructions),
//       status: input.status,
//     }));
//   });
//   const created = await RosterAssignment.insertMany(
//     documents,
//     { ordered: true },
//   );

//   await Promise.all(created.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
//   if (roster.status === "PUBLISHED") {
//     await Promise.all(created.map((assignment) => sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED")));
//   }
//   const populated = await RosterAssignment.find({ _id: { $in: created.map((assignment) => assignment._id) } })
//     .populate("employeeId")
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId")
//     .sort({ pickupDateTime: 1 });
//   return {
//     rosterAssignments: populated.map((assignment) => serializeAssignment(assignment as any)),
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
//   const oldGroup = getDailyTransportGroup(assignment);

//   ensureRosterDateWithinWeek(roster as any, nextRosterDate);
//   await ensureEmployee(nextEmployeeId);
//   await ensureDriver(nextDriverId);
//   await ensureCab(nextCabId);
//   await ensureRoute(nextRouteId);
//   await ensureShift(nextShiftId);
//   await validateCabCapacity(nextCabId, nextRosterDate, nextShiftId, assignment._id.toString());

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
//       .populate("employeeId")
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
//     return serializeAssignment(populated as any);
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
//   const oldGroup = getDailyTransportGroup(assignment);
//   await ensureRoster(String(assignment.rosterId));
//   await assignment.deleteOne();
//   await rebuildDailyTransportRecordForGroup(oldGroup);
//   await logAudit({ action: "ROSTER_ASSIGNMENT_DELETED", entity: "RosterAssignment", entityId: id, oldValue });
// };

// export const getDriverDashboard = async (driverId: string, rosterDate: Date = new Date()) => {
//   const assignments = await RosterAssignment.find({
//     driverId,
//     rosterDate: toRosterRangeDate(rosterDate),
//     status: "ASSIGNED",
//   })
//     .populate("employeeId")
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId")
//     .sort({ rosterDate: 1, pickupDateTime: 1 });

//   const publishedAssignments = assignments.filter((assignment) => {
//     const roster = assignment.rosterId as any;
//     return roster?.status === "PUBLISHED";
//   });

//   const groups = groupAssignmentsForDashboard(publishedAssignments.map((assignment) => serializeAssignment(assignment as any)));
//   return enrichGroupsWithTripStatus(groups, driverId);
// };

// export const getEmployeeDashboard = async (employeeIdentifier: string, rosterDate?: Date) => {
//   const employee = await Employee.findOne({ employeeId: employeeIdentifier });
//   if (!employee) {
//     throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
//   }

//   const filter: Record<string, unknown> = {
//     employeeId: employee._id,
//     status: "ASSIGNED",
//   };
//   if (rosterDate) filter.rosterDate = toRosterRangeDate(rosterDate);

//   const assignments = await RosterAssignment.find(filter)
//     .populate("employeeId")
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId")
//     .sort({ rosterDate: 1, pickupDateTime: 1 });

//   const publishedAssignments = assignments.filter((assignment) => {
//     const roster = assignment.rosterId as any;
//     return roster?.status === "PUBLISHED";
//   });

//   return groupAssignmentsForDashboard(publishedAssignments.map((assignment) => serializeAssignment(assignment as any)));
// };

// export const getManagerSummary = async (rosterDate: Date = new Date()) => {
//   const key = toDateKey(rosterDate);
//   const assignments = await RosterAssignment.find({
//     rosterDate: toRosterRangeDate(rosterDate),
//     status: "ASSIGNED",
//   })
//     .populate("employeeId")
//     .populate("driverId")
//     .populate("cabId")
//     .populate("routeId")
//     .populate("shiftId")
//     .populate("rosterId");

//   const publishedAssignments = assignments.filter((assignment) => {
//     const roster = assignment.rosterId as any;
//     return roster?.status === "PUBLISHED";
//   });

//   const active = publishedAssignments.map((assignment) => serializeAssignment(assignment as any));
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
//       status: assignment.status,
//       transportInstructions: assignment.transportInstructions,
//       rosterStatus: assignment.rosterStatus,
//       originalRosterStatus: assignment.originalRosterStatus,
//       transportStatus: assignment.transportStatus,
//       pickupStatus: assignment.pickupStatus,
//       dropStatus: assignment.dropStatus,
//       pickupOtpStatus: assignment.pickupOtpStatus,
//       dropOtpStatus: assignment.dropOtpStatus,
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

// const groupAssignmentsForDashboard = (assignments: Array<ReturnType<typeof serializeAssignment>>) => {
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
//     existing.employees.push({
//       id: assignment.id,
//       employee: assignment.employee,
//       pickupLocation: assignment.pickupLocation,
//       pickupDateTime: assignment.pickupDateTime,
//       dropLocation: assignment.dropLocation,
//       dropDateTime: assignment.dropDateTime,
//       status: assignment.status,
//       transportInstructions: assignment.transportInstructions,
//       rosterStatus: assignment.rosterStatus,
//       originalRosterStatus: assignment.originalRosterStatus,
//       transportStatus: assignment.transportStatus,
//       pickupStatus: assignment.pickupStatus,
//       dropStatus: assignment.dropStatus,
//       pickupOtpStatus: assignment.pickupOtpStatus,
//       dropOtpStatus: assignment.dropOtpStatus,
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
import { Employee } from "../models/Employee";
import { RosterAssignment } from "../models/RosterAssignment";
import { Shift } from "../models/Shift";
import { TripRecord } from "../models/TripRecord";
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
import { Types } from "mongoose";

type SerializedEntity = Record<string, unknown> & { id?: string };

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const formatDateOnly = (value: Date): string => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDateKey = (value: Date): string => formatDateOnly(new Date(value));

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

const serializeEmployee = (value: unknown): unknown => {
  if (isRecord(value) && typeof value.toEmployee === "function") {
    return value.toEmployee();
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

const serializeAssignment = (assignment: {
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
  rosterStatus?: string;
  originalRosterStatus?: string;
  transportStatus?: string;
  exceptionReason?: string;
  exceptionComment?: string;
  pickupStatus?: string;
  dropStatus?: string;
  pickupOtpStatus?: string;
  dropOtpStatus?: string;
  calledInformed?: boolean;
  calledInformedAt?: Date;
  pickupTimestamp?: Date;
  dropTimestamp?: Date;
  ncnsTimestamp?: Date;
  pickupLocationData?: unknown;
  dropLocationData?: unknown;
  transportInstructions?: string;
  status: string;
  createdAt?: Date;
  updatedAt?: Date;
  roster?: unknown;
}) => ({
  id: assignment._id.toString(),
  rosterId: getIdString(assignment.rosterId),
  rosterDate: assignment.rosterDate,
  employeeId: getIdString(assignment.employeeId),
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
  rosterStatus: assignment.rosterStatus ?? "P",
  originalRosterStatus: assignment.originalRosterStatus,
  transportStatus: assignment.transportStatus ?? "PENDING",
  exceptionReason: assignment.exceptionReason,
  exceptionComment: assignment.exceptionComment,
  pickupStatus: assignment.pickupStatus ?? "NOT_STARTED",
  dropStatus: assignment.dropStatus ?? "NOT_STARTED",
  pickupOtpStatus: assignment.pickupOtpStatus ?? "NOT_GENERATED",
  dropOtpStatus: assignment.dropOtpStatus ?? "NOT_GENERATED",
  calledInformed: assignment.calledInformed ?? false,
  calledInformedAt: assignment.calledInformedAt,
  pickupTimestamp: assignment.pickupTimestamp,
  dropTimestamp: assignment.dropTimestamp,
  ncnsTimestamp: assignment.ncnsTimestamp,
  pickupLocationData: assignment.pickupLocationData,
  dropLocationData: assignment.dropLocationData,
  transportInstructions: assignment.transportInstructions,
  status: assignment.status,
  createdAt: assignment.createdAt,
  updatedAt: assignment.updatedAt,
  employee: serializeEmployee(assignment.employeeId),
  driver: serializeUser(assignment.driverId),
  cab: serializeCab(assignment.cabId),
  route: serializeRoute(assignment.routeId),
  shift: serializeShift(assignment.shiftId),
  roster: isRecord(assignment.roster) ? serializeRoster(assignment.roster) : assignment.roster,
});

const populateRosterAssignments = () =>
  RosterAssignment.find()
    .populate("employeeId")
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

const ensureEmployee = async (employeeId: string) => {
  const employee = await Employee.findById(employeeId);
  if (!employee) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  if (!employee.isActive) {
    throw new ApiError(400, "Inactive employees cannot be assigned.", "EMPLOYEE_INACTIVE");
  }
  return employee;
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

const countCabAssignments = async (cabId: string, rosterDate: Date, shiftId: string, ignoreAssignmentId?: string) => {
  const query: Record<string, unknown> = {
    cabId,
    rosterDate,
    shiftId,
    status: "ASSIGNED",
  };
  if (ignoreAssignmentId) {
    query._id = { $ne: ignoreAssignmentId };
  }
  return RosterAssignment.countDocuments(query);
};

const validateCabCapacity = async (cabId: string, rosterDate: Date, shiftId: string, ignoreAssignmentId?: string) => {
  const cab = await ensureCab(cabId);
  const assignedCount = await countCabAssignments(cabId, rosterDate, shiftId, ignoreAssignmentId);
  if (assignedCount >= cab.capacity) {
    throw new ApiError(
      400,
      "This cab has reached its maximum capacity.",
      "CAB_CAPACITY_EXCEEDED",
      { cabId, rosterDate, shiftId, capacity: cab.capacity, assignedCount },
    );
  }
};

const validateCabCapacityForBulk = async (cabId: string, rosterDate: Date, shiftId: string, newAssignmentCount: number) => {
  const cab = await ensureCab(cabId);
  const assignedCount = await countCabAssignments(cabId, rosterDate, shiftId);
  if (assignedCount + newAssignmentCount > cab.capacity) {
    throw new ApiError(
      400,
      "This cab has reached its maximum capacity.",
      "CAB_CAPACITY_EXCEEDED",
      { cabId, rosterDate, shiftId, capacity: cab.capacity, assignedCount, requestedCount: newAssignmentCount },
    );
  }
};

const getBulkAssignmentRows = (input: BulkRosterAssignmentInput) => {
  if (input.employeeAssignments?.length) {
    return input.employeeAssignments.map((assignment) => ({
      employeeId: assignment.employeeId,
      pickupLocation: assignment.pickupLocation.trim(),
    }));
  }

  return (input.employeeIds ?? []).map((employeeId) => ({
    employeeId,
    pickupLocation: input.pickupLocation?.trim() ?? "",
  }));
};

// FIXED: Get bulk roster dates with proper timezone handling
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
    
    // Normalize to start of day in local timezone
    const normalized = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const key = formatDateOnly(normalized);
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

// FIXED: Combine date with time using proper timezone handling
const combineDateWithTime = (date: Date, timeSource: Date, bumpToNextDay = false): Date => {
  console.log(`Combining date: ${date.toISOString()} with time from: ${timeSource.toISOString()}`);
  const combined = new Date(date);
  combined.setHours(timeSource.getHours(), timeSource.getMinutes(), timeSource.getSeconds(), timeSource.getMilliseconds());
  if (bumpToNextDay) {
    combined.setDate(combined.getDate() + 1);
  }
  console.log(`Combined result: ${combined.toISOString()}`);
  return combined;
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

// FIXED: Normalize date to start of day in local timezone
const toRosterRangeDate = (value: Date | string): Date => {
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) {
    throw new ApiError(400, "Invalid date provided.", "INVALID_DATE");
  }
  // Return date with time set to midnight in local timezone
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  console.log(`toRosterRangeDate: input=${value}, output=${normalized.toISOString()}`);
  return normalized;
};

// FIXED: Ensure roster date falls within the week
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
        .populate("employeeId")
        .populate("driverId")
        .populate("cabId")
        .populate("routeId")
        .populate("shiftId")
        .sort({ pickupDateTime: 1 })
    : [];

  const assignmentsByRoster = new Map<string, unknown[]>();
  assignments.forEach((assignment) => {
    const rosterId = getIdString(assignment.rosterId);
    const list = assignmentsByRoster.get(rosterId) ?? [];
    list.push(serializeAssignment(assignment as any));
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
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .sort({ pickupDateTime: 1 });
  return {
    roster: {
      ...serializeRoster(roster),
      assignments: assignments.map((assignment) => serializeAssignment(assignment as any)),
    },
  };
};

export const createRoster = async (input: CreateRosterInput, createdBy: string) => {
  const weekStartDate = toRosterRangeDate(input.weekStartDate);
  const weekEndDate = toRosterRangeDate(input.weekEndDate);
  if (weekEndDate.getTime() < weekStartDate.getTime()) {
    throw new ApiError(400, "Week end date must be on or after the start date.", "INVALID_ROSTER_WEEK");
  }

  const roster = await WeeklyRoster.create({
    weekStartDate,
    weekEndDate,
    status: "DRAFT",
    createdBy,
  });
  return serializeRoster(roster);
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

  const byCabShiftDate = new Map<string, number>();
  for (const assignment of assignments) {
    if (assignment.status !== "ASSIGNED") {
      continue;
    }
    await ensureEmployee(getIdString(assignment.employeeId));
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

    const key = `${getIdString(assignment.cabId)}|${parseDateKey(assignment.rosterDate)}|${getIdString(assignment.shiftId)}`;
    const current = byCabShiftDate.get(key) ?? 0;
    byCabShiftDate.set(key, current + 1);
    const cab = await Cab.findById(getIdString(assignment.cabId));
    if (cab && byCabShiftDate.get(key)! > cab.capacity) {
      throw new ApiError(
        400,
        "This cab has reached its maximum capacity.",
        "CAB_CAPACITY_EXCEEDED",
        { cabId: getIdString(assignment.cabId), rosterDate: assignment.rosterDate, shiftId: getIdString(assignment.shiftId), capacity: cab.capacity },
      );
    }
  }
};

export const publishRoster = async (id: string, actor?: AuthUser, ip?: string) => {
  const roster = await ensureDraftRoster(id);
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

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    RosterAssignment.find(rosterFilter)
      .populate("employeeId")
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

  const normalizedSearch = query.search?.trim().toLowerCase();
  const filteredItems = normalizedSearch
    ? items.filter((assignment) => {
        const employee = serializeEmployee((assignment as any).employeeId) as { name?: string; employeeId?: string } | undefined;
        const driver = serializeUser((assignment as any).driverId) as { name?: string; email?: string; vehicleNumber?: string } | undefined;
        const cab = serializeCab((assignment as any).cabId) as { cabNumber?: string; registrationNumber?: string } | undefined;
        const route = serializeRoute((assignment as any).routeId) as { routeName?: string; routeCode?: string } | undefined;
        const shift = serializeShift((assignment as any).shiftId) as { shiftName?: string; shiftCode?: string } | undefined;
        return (
          employee?.name?.toLowerCase().includes(normalizedSearch) ||
          employee?.employeeId?.toLowerCase().includes(normalizedSearch) ||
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

  return {
    items: filteredItems.map((assignment) => serializeAssignment(assignment as any)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const createRosterAssignment = async (input: CreateRosterAssignmentInput) => {
  const roster = await ensureRoster(input.rosterId);
  ensureRosterDateWithinWeek(roster as any, input.rosterDate);
  await ensureEmployee(input.employeeId);
  await ensureDriver(input.driverId);
  await ensureCab(input.cabId);
  await ensureRoute(input.routeId);
  await ensureShift(input.shiftId);
  await validateCabCapacity(input.cabId, toRosterRangeDate(input.rosterDate), input.shiftId);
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
      rosterStatus: input.rosterStatus,
      originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
      ...initialState,
      transportInstructions: normalizeOptional(input.transportInstructions),
      status: input.status,
    });
    const populated = await RosterAssignment.findById(assignment._id)
      .populate("employeeId")
      .populate("driverId")
      .populate("cabId")
      .populate("routeId")
      .populate("shiftId")
      .populate("rosterId");
    await rebuildDailyTransportRecordForAssignment(assignment._id.toString());
    if (roster.status === "PUBLISHED") {
      await sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED");
    }
    return serializeAssignment(populated as any);
  } catch (error) {
    const mappedError = mapDuplicateRosterError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

// FIXED: Create bulk roster assignments with proper date handling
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
  
  // Validate each date against the roster week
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

  await Promise.all(uniqueEmployeeIds.map((employeeId) => ensureEmployee(employeeId)));
  await ensureDriver(input.driverId);
  await ensureCab(input.cabId);
  await ensureRoute(input.routeId);
  await ensureShift(input.shiftId);
  await Promise.all(
    rosterDates.map((rosterDate) => validateCabCapacityForBulk(input.cabId, rosterDate, input.shiftId, assignmentRows.length)),
  );

  const existingAssignments = await RosterAssignment.find({
    rosterId: input.rosterId,
    rosterDate: { $in: rosterDates },
    employeeId: { $in: uniqueEmployeeIds },
  }).populate("employeeId");
  if (existingAssignments.length > 0) {
    const employeeLabels = existingAssignments
      .map((assignment) => {
        const employee = assignment.employeeId as any;
        const rosterDate = assignment.rosterDate.toISOString().slice(0, 10);
        return `${employee?.employeeId ?? getIdString(assignment.employeeId)} (${rosterDate})`;
      })
      .join(", ");
    throw new ApiError(409, "One or more employees already have an assignment for this roster date.", "ROSTER_EMPLOYEE_ALREADY_ASSIGNED", {
      employees: employeeLabels,
    });
  }

  const initialState = deriveInitialTransportState(input.rosterStatus);
  const documents = rosterDates.flatMap((rosterDate) => {
    const pickupDateTime = combineDateWithTime(rosterDate, input.pickupDateTime);
    const sameDayDropDateTime = combineDateWithTime(rosterDate, input.dropDateTime);
    const dropDateTime = sameDayDropDateTime.getTime() <= pickupDateTime.getTime()
      ? combineDateWithTime(rosterDate, input.dropDateTime, true)
      : sameDayDropDateTime;

    return assignmentRows.map((assignmentRow) => ({
      rosterId: input.rosterId,
      rosterDate,
      employeeId: assignmentRow.employeeId,
      driverId: input.driverId,
      cabId: input.cabId,
      routeId: input.routeId,
      shiftId: input.shiftId,
      pickupLocation: assignmentRow.pickupLocation,
      shiftStartDateTime: input.shiftStartDateTime ? combineDateWithTime(rosterDate, input.shiftStartDateTime) : pickupDateTime,
      shiftEndDateTime: input.shiftEndDateTime ? combineDateWithTime(rosterDate, input.shiftEndDateTime, dropDateTime.getDate() !== rosterDate.getDate()) : dropDateTime,
      pickupDateTime,
      dropLocation: input.dropLocation.trim(),
      dropDateTime,
      rosterStatus: input.rosterStatus,
      originalRosterStatus: normalizeOptional(input.originalRosterStatus) ?? input.rosterStatus,
      ...initialState,
      transportInstructions: normalizeOptional(input.transportInstructions),
      status: input.status,
    }));
  });
  
  console.log(`Creating ${documents.length} assignment documents`);
  const created = await RosterAssignment.insertMany(documents, { ordered: true });

  await Promise.all(created.map((assignment) => rebuildDailyTransportRecordForAssignment(assignment._id.toString())));
  if (roster.status === "PUBLISHED") {
    await Promise.all(created.map((assignment) => sendRosterEmailForAssignment(assignment._id.toString(), "ROSTER_UPDATED")));
  }
  const populated = await RosterAssignment.find({ _id: { $in: created.map((assignment) => assignment._id) } })
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ pickupDateTime: 1 });
  
  console.log(`Successfully created ${populated.length} assignments`);
  console.log('===== createBulkRosterAssignments END =====');
  
  return {
    rosterAssignments: populated.map((assignment) => serializeAssignment(assignment as any)),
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
  await ensureEmployee(nextEmployeeId);
  await ensureDriver(nextDriverId);
  await ensureCab(nextCabId);
  await ensureRoute(nextRouteId);
  await ensureShift(nextShiftId);
  await validateCabCapacity(nextCabId, nextRosterDate, nextShiftId, assignment._id.toString());

  if (input.rosterDate !== undefined) assignment.rosterDate = nextRosterDate;
  if (input.employeeId !== undefined) assignment.employeeId = nextEmployeeId as never;
  if (input.driverId !== undefined) assignment.driverId = nextDriverId as never;
  if (input.cabId !== undefined) assignment.cabId = nextCabId as never;
  if (input.routeId !== undefined) assignment.routeId = nextRouteId as never;
  if (input.shiftId !== undefined) assignment.shiftId = nextShiftId as never;
  if (input.pickupLocation !== undefined) assignment.pickupLocation = input.pickupLocation.trim();
  if (input.shiftStartDateTime !== undefined) assignment.shiftStartDateTime = input.shiftStartDateTime;
  if (input.shiftEndDateTime !== undefined) assignment.shiftEndDateTime = input.shiftEndDateTime;
  if (input.pickupDateTime !== undefined) assignment.pickupDateTime = input.pickupDateTime;
  if (input.dropLocation !== undefined) assignment.dropLocation = input.dropLocation.trim();
  if (input.dropDateTime !== undefined) assignment.dropDateTime = input.dropDateTime;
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
      .populate("employeeId")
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
    return serializeAssignment(populated as any);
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
  const assignments = await RosterAssignment.find({
    driverId,
    rosterDate: toRosterRangeDate(rosterDate),
    status: "ASSIGNED",
  })
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ rosterDate: 1, pickupDateTime: 1 });

  const publishedAssignments = assignments.filter((assignment) => {
    const roster = assignment.rosterId as any;
    return roster?.status === "PUBLISHED";
  });

  const groups = groupAssignmentsForDashboard(publishedAssignments.map((assignment) => serializeAssignment(assignment as any)));
  return enrichGroupsWithTripStatus(groups, driverId);
};

export const getEmployeeDashboard = async (employeeIdentifier: string, rosterDate?: Date) => {
  const employee = await Employee.findOne({ employeeId: employeeIdentifier });
  if (!employee) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }

  const filter: Record<string, unknown> = {
    employeeId: employee._id,
    status: "ASSIGNED",
  };
  if (rosterDate) filter.rosterDate = toRosterRangeDate(rosterDate);

  const assignments = await RosterAssignment.find(filter)
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId")
    .sort({ rosterDate: 1, pickupDateTime: 1 });

  const publishedAssignments = assignments.filter((assignment) => {
    const roster = assignment.rosterId as any;
    return roster?.status === "PUBLISHED";
  });

  return groupAssignmentsForDashboard(publishedAssignments.map((assignment) => serializeAssignment(assignment as any)));
};

export const getManagerSummary = async (rosterDate: Date = new Date()) => {
  const key = toDateKey(rosterDate);
  const assignments = await RosterAssignment.find({
    rosterDate: toRosterRangeDate(rosterDate),
    status: "ASSIGNED",
  })
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId")
    .populate("rosterId");

  const publishedAssignments = assignments.filter((assignment) => {
    const roster = assignment.rosterId as any;
    return roster?.status === "PUBLISHED";
  });

  const active = publishedAssignments.map((assignment) => serializeAssignment(assignment as any));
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
      status: assignment.status,
      transportInstructions: assignment.transportInstructions,
      rosterStatus: assignment.rosterStatus,
      originalRosterStatus: assignment.originalRosterStatus,
      transportStatus: assignment.transportStatus,
      pickupStatus: assignment.pickupStatus,
      dropStatus: assignment.dropStatus,
      pickupOtpStatus: assignment.pickupOtpStatus,
      dropOtpStatus: assignment.dropOtpStatus,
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

const groupAssignmentsForDashboard = (assignments: Array<ReturnType<typeof serializeAssignment>>) => {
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
    existing.employees.push({
      id: assignment.id,
      employee: assignment.employee,
      pickupLocation: assignment.pickupLocation,
      pickupDateTime: assignment.pickupDateTime,
      dropLocation: assignment.dropLocation,
      dropDateTime: assignment.dropDateTime,
      status: assignment.status,
      transportInstructions: assignment.transportInstructions,
      rosterStatus: assignment.rosterStatus,
      originalRosterStatus: assignment.originalRosterStatus,
      transportStatus: assignment.transportStatus,
      pickupStatus: assignment.pickupStatus,
      dropStatus: assignment.dropStatus,
      pickupOtpStatus: assignment.pickupOtpStatus,
      dropOtpStatus: assignment.dropOtpStatus,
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