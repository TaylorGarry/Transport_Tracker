import { Employee } from "../models/Employee";
import { RosterAssignment } from "../models/RosterAssignment";
import { WeeklyRoster } from "../models/WeeklyRoster";
import type { AuthUser } from "../models/User";
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
import { deriveInitialTransportState, normalizeRosterStatus } from "./transportRules";
import type { RosterStatusImportInput } from "../validators/rosterStatusImportSchemas";

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exactRegex = (value: string): RegExp => new RegExp(`^${escapeRegExp(value.trim())}$`, "i");

const toDateOnly = (value: Date | string): Date => {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const rosterWeekContainsDate = (weekStart: Date, weekEnd: Date, rosterDate: Date): boolean => {
  const candidate = toDateOnly(rosterDate).getTime();
  return candidate >= toDateOnly(weekStart).getTime() && candidate <= toDateOnly(weekEnd).getTime();
};

export const importRosterStatuses = async (rosterId: string, input: RosterStatusImportInput, actor: AuthUser, ip?: string) => {
  const roster = await WeeklyRoster.findById(rosterId);
  if (!roster) {
    throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
  }

  const dedupedRows = new Map<string, { employeeId: string; rosterDate: Date; rosterStatus: string }>();
  input.rows.forEach((row) => {
    const rosterStatus = normalizeRosterStatus(String(row.rosterStatus)) ?? String(row.rosterStatus).trim().toUpperCase();
    const normalizedRow = {
      employeeId: row.employeeId.trim(),
      rosterDate: toDateOnly(row.rosterDate),
      rosterStatus,
    };
    dedupedRows.set(`${normalizedRow.employeeId}|${normalizedRow.rosterDate.toISOString().slice(0, 10)}`, normalizedRow);
  });

  const issues: string[] = [];
  const updatedAssignmentIds: string[] = [];
  let matchedRows = 0;

  for (const row of dedupedRows.values()) {
    if (!rosterWeekContainsDate(roster.weekStartDate, roster.weekEndDate, row.rosterDate)) {
      issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): date is outside the roster week.`);
      continue;
    }

    const employee = await Employee.findOne({ employeeId: exactRegex(row.employeeId), isActive: true });
    if (!employee) {
      issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): employee not found.`);
      continue;
    }

    const assignment = await RosterAssignment.findOne({
      rosterId,
      rosterDate: row.rosterDate,
      employeeId: employee._id,
    });
    if (!assignment) {
      issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): assignment not found.`);
      continue;
    }

    const nextStatus = normalizeRosterStatus(row.rosterStatus);
    if (!nextStatus) {
      issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): unsupported roster status "${row.rosterStatus}".`);
      continue;
    }

    assignment.rosterStatus = nextStatus;
    if (!assignment.originalRosterStatus) {
      assignment.originalRosterStatus = nextStatus;
    }
    assignment.rosterStatusImported = true;
    Object.assign(assignment, deriveInitialTransportState(nextStatus));
    await assignment.save();
    updatedAssignmentIds.push(assignment._id.toString());
    matchedRows += 1;
  }

  await Promise.all(updatedAssignmentIds.map((assignmentId) => rebuildDailyTransportRecordForAssignment(assignmentId)));

  await logAudit({
    actor,
    action: "ROSTER_STATUS_IMPORT",
    entity: "WeeklyRoster",
    entityId: rosterId,
    newValue: {
      sourceFileName: input.sourceFileName ?? "",
      totalRows: input.rows.length,
      uniqueRows: dedupedRows.size,
      matchedRows,
      updatedAssignments: updatedAssignmentIds.length,
      issues,
    },
    ip,
  });

  return {
    rosterId,
    sourceFileName: input.sourceFileName ?? "",
    totalRows: input.rows.length,
    uniqueRows: dedupedRows.size,
    matchedRows,
    updatedAssignments: updatedAssignmentIds.length,
    skippedRows: dedupedRows.size - matchedRows,
    issues,
  };
};
