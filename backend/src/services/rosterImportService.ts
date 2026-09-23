import mongoose from "mongoose";
import { Cab } from "../models/Cab";
import { Employee } from "../models/Employee";
import { RosterAssignment } from "../models/RosterAssignment";
import { Shift } from "../models/Shift";
import { TransportRoute } from "../models/TransportRoute";
import { User } from "../models/User";
import { WeeklyRoster } from "../models/WeeklyRoster";
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
import { deriveInitialTransportState, normalizeRosterStatus } from "./transportRules";
import type { AuthUser } from "../models/User";
import type { RosterImportConfirmInput, RosterImportPreviewInput } from "../validators/rosterImportSchemas";

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exactRegex = (value: string) => new RegExp(`^${escapeRegExp(value.trim())}$`, "i");
const toDateOnly = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
const serializeDoc = (doc: any) => (doc?.toEmployee ? doc.toEmployee() : doc?.toAuthUser ? doc.toAuthUser() : doc?.toCab ? doc.toCab() : doc?.toTransportRoute ? doc.toTransportRoute() : doc?.toShift ? doc.toShift() : doc);

const matchOne = async <T>(items: T[], unmatchedReason: string, ambiguousReason: string) => {
  if (items.length === 0) return { item: null, issue: unmatchedReason };
  if (items.length > 1) return { item: null, issue: ambiguousReason };
  return { item: items[0], issue: null };
};

const matchEmployee = async (employeeId?: string, pseudoName?: string) => {
  if (employeeId?.trim()) {
    const employee = await Employee.findOne({ employeeId: exactRegex(employeeId), isActive: true });
    if (employee) return { employee, issue: null };
  }
  if (pseudoName?.trim()) {
    const matches = await Employee.find({ pseudoName: exactRegex(pseudoName), isActive: true });
    const result = await matchOne(matches, "Employee could not be uniquely matched.", "Pseudo name matched multiple employees.");
    return { employee: result.item, issue: result.issue };
  }
  return { employee: null, issue: "Employee ID or pseudo name is required." };
};

const matchDriver = async (driverEmail?: string, driverName?: string) => {
  const query = driverEmail?.trim()
    ? { email: exactRegex(driverEmail), role: "DRIVER", isActive: true }
    : driverName?.trim()
      ? { name: exactRegex(driverName), role: "DRIVER", isActive: true }
      : null;
  if (!query) return { driver: null, issue: "Driver email or name is required." };
  const matches = await User.find(query as any);
  const result = await matchOne(matches, "Driver could not be matched.", "Driver matched multiple users.");
  return { driver: result.item, issue: result.issue };
};

const matchRoute = async (routeCode?: string, routeName?: string) => {
  const query = routeCode?.trim()
    ? { routeCode: exactRegex(routeCode), isActive: true }
    : routeName?.trim()
      ? { routeName: exactRegex(routeName), isActive: true }
      : null;
  if (!query) return { route: null, issue: "Route code or name is required." };
  const matches = await TransportRoute.find(query as any);
  const result = await matchOne(matches, "Route could not be matched.", "Route matched multiple records.");
  return { route: result.item, issue: result.issue };
};

const matchCab = async (cabNumber?: string) => {
  if (!cabNumber?.trim()) return { cab: null, issue: "Cab number is required." };
  const matches = await Cab.find({ cabNumber: exactRegex(cabNumber), isActive: true });
  const result = await matchOne(matches, "Cab could not be matched.", "Cab matched multiple records.");
  return { cab: result.item, issue: result.issue };
};

const matchShift = async (shiftCode?: string) => {
  if (!shiftCode?.trim()) return { shift: null, issue: "Shift code is required." };
  const matches = await Shift.find({ shiftCode: exactRegex(shiftCode), isActive: true });
  const result = await matchOne(matches, "Shift could not be matched.", "Shift matched multiple records.");
  return { shift: result.item, issue: result.issue };
};

export const previewRosterImport = async (input: RosterImportPreviewInput) => {
  const rows = await Promise.all(
    input.rows.map(async (row, index) => {
      const issues: string[] = [];
      const rosterStatus = normalizeRosterStatus(row.rosterStatus);
      if (!rosterStatus) issues.push(`Unsupported roster status: ${row.rosterStatus}`);

      const [{ employee, issue: employeeIssue }, { driver, issue: driverIssue }, { route, issue: routeIssue }, { cab, issue: cabIssue }, { shift, issue: shiftIssue }] =
        await Promise.all([
          matchEmployee(row.employeeId, row.pseudoName),
          matchDriver(row.driverEmail, row.driverName),
          matchRoute(row.routeCode, row.routeName),
          matchCab(row.cabNumber),
          matchShift(row.shiftCode),
        ]);
      [employeeIssue, driverIssue, routeIssue, cabIssue, shiftIssue].filter(Boolean).forEach((issue) => issues.push(String(issue)));

      if (new Date(row.dropDateTime).getTime() <= new Date(row.pickupDateTime).getTime()) {
        issues.push("Drop datetime must be after pickup datetime.");
      }
      if (new Date(row.shiftEndDateTime).getTime() <= new Date(row.shiftStartDateTime).getTime()) {
        issues.push("Shift end datetime must be after shift start datetime.");
      }

      return {
        rowNumber: index + 1,
        source: row,
        rosterStatus,
        matched: issues.length === 0,
        issues,
        employee: serializeDoc(employee),
        driver: serializeDoc(driver),
        route: serializeDoc(route),
        cab: serializeDoc(cab),
        shift: serializeDoc(shift),
        resolved: {
          employeeId: employee?._id.toString(),
          driverId: driver?._id.toString(),
          routeId: route?._id.toString(),
          cabId: cab?._id.toString(),
          shiftId: shift?._id.toString(),
        },
      };
    }),
  );
  return {
    rows,
    canImport: rows.every((row) => row.matched),
    counts: {
      total: rows.length,
      valid: rows.filter((row) => row.matched).length,
      invalid: rows.filter((row) => !row.matched).length,
    },
  };
};

const ensureCapacity = async (rows: Array<{ cabId: string; shiftId: string; rosterDate: Date }>) => {
  const capacityByCab = new Map<string, number>();
  for (const row of rows) {
    if (!capacityByCab.has(row.cabId)) {
      const cab = await Cab.findById(row.cabId);
      if (!cab) throw new ApiError(404, "Cab not found.", "CAB_NOT_FOUND");
      capacityByCab.set(row.cabId, cab.capacity);
    }
  }
  const grouped = new Map<string, number>();
  rows.forEach((row) => {
    const key = `${row.cabId}|${row.shiftId}|${row.rosterDate.toISOString().slice(0, 10)}`;
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  });
  for (const [key, count] of grouped) {
    const [cabId] = key.split("|");
    const capacity = capacityByCab.get(cabId) ?? 0;
    if (count > capacity) {
      throw new ApiError(400, "This cab has reached its maximum capacity.", "CAB_CAPACITY_EXCEEDED", { cabId, capacity, assignedCount: count });
    }
  }
};

export const confirmRosterImport = async (input: RosterImportConfirmInput, actor: AuthUser, ip?: string) => {
  const preview = await previewRosterImport(input);
  if (!preview.canImport) {
    throw new ApiError(400, "Import contains unresolved rows.", "ROSTER_IMPORT_INVALID", preview);
  }

  const weekStartDate = toDateOnly(input.weekStartDate);
  const weekEndDate = toDateOnly(input.weekEndDate);
  const resolvedRows = preview.rows.map((row) => ({
    source: row.source,
    rosterStatus: row.rosterStatus!,
    employeeId: row.resolved.employeeId!,
    driverId: row.resolved.driverId!,
    routeId: row.resolved.routeId!,
    cabId: row.resolved.cabId!,
    shiftId: row.resolved.shiftId!,
    rosterDate: toDateOnly(new Date(row.source.rosterDate)),
  }));
  await ensureCapacity(resolvedRows);

  const session = await mongoose.startSession();
  let rosterId = "";
  const assignmentIds: string[] = [];
  try {
    await session.withTransaction(async () => {
      const [roster] = await WeeklyRoster.create(
        [{ weekStartDate, weekEndDate, status: "DRAFT", createdBy: actor.id }],
        { session },
      );
      rosterId = roster._id.toString();

      for (const row of resolvedRows) {
        const state = deriveInitialTransportState(row.rosterStatus);
        const [assignment] = await RosterAssignment.create(
          [
            {
              rosterId: roster._id,
              rosterDate: row.rosterDate,
              employeeId: row.employeeId,
              driverId: row.driverId,
              cabId: row.cabId,
              routeId: row.routeId,
              shiftId: row.shiftId,
              pickupLocation: row.source.pickupLocation.trim(),
              shiftStartDateTime: row.source.shiftStartDateTime,
              shiftEndDateTime: row.source.shiftEndDateTime,
              pickupDateTime: row.source.pickupDateTime,
              dropLocation: row.source.dropLocation.trim(),
              dropDateTime: row.source.dropDateTime,
              rosterStatus: row.rosterStatus,
              originalRosterStatus: row.source.rosterStatus,
              ...state,
              transportInstructions: row.source.transportInstructions?.trim(),
              status: "ASSIGNED",
            },
          ],
          { session },
        );
        assignmentIds.push(assignment._id.toString());
      }
    });
  } finally {
    await session.endSession();
  }

  await Promise.all(assignmentIds.map((assignmentId) => rebuildDailyTransportRecordForAssignment(assignmentId)));
  await logAudit({ actor, action: "ROSTER_IMPORT_CREATED", entity: "WeeklyRoster", entityId: rosterId, newValue: { assignmentCount: assignmentIds.length }, ip });
  return { rosterId, assignmentCount: assignmentIds.length };
};
