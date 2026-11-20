import { RosterAssignment } from "../models/RosterAssignment";
import { WeeklyRoster } from "../models/WeeklyRoster";
import type { AuthUser } from "../models/User";
import { ApiError } from "../utils/apiError";
import { logAudit } from "./auditService";
import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
import { deriveInitialTransportState, normalizeRosterStatus } from "./transportRules";
import { findTaskManagerEmployeesByIdentifiers } from "./employeeService";
import type { RosterStatusImportInput } from "../validators/rosterStatusImportSchemas";

const IST_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const toIstDateKey = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  const parts = IST_DATE_FORMATTER.formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

const istDateStart = (dateKey: string): Date => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day) - 330 * 60_000);
};

const rosterWeekContainsDate = (weekStart: Date, weekEnd: Date, rosterDateKey: string): boolean => {
  const candidate = istDateStart(rosterDateKey).getTime();
  const start = istDateStart(toIstDateKey(weekStart)).getTime();
  const endExclusive = istDateStart(toIstDateKey(weekEnd)).getTime() + 24 * 60 * 60_000;
  return candidate >= start && candidate < endExclusive;
};

export const importRosterStatuses = async (rosterId: string, input: RosterStatusImportInput, actor: AuthUser, ip?: string) => {
  const roster = await WeeklyRoster.findById(rosterId);
  if (!roster) {
    throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
  }

  const dedupedRows = new Map<string, { employeeId: string; rosterDateKey: string; rosterStatus: string }>();
  input.rows.forEach((row) => {
    const rosterStatus = normalizeRosterStatus(String(row.rosterStatus)) ?? String(row.rosterStatus).trim().toUpperCase();
    const normalizedRow = {
      employeeId: row.employeeId.trim(),
      rosterDateKey: toIstDateKey(row.rosterDate),
      rosterStatus,
    };
    dedupedRows.set(`${normalizedRow.employeeId}|${normalizedRow.rosterDateKey}`, normalizedRow);
  });

  const issues: string[] = [];
  const updatedAssignmentIds: string[] = [];
  let matchedRows = 0;
  const taskManagerEmployees = await findTaskManagerEmployeesByIdentifiers(
    [...dedupedRows.values()].map((row) => row.employeeId),
  );

  for (const row of dedupedRows.values()) {
    if (!rosterWeekContainsDate(roster.weekStartDate, roster.weekEndDate, row.rosterDateKey)) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): date is outside the roster week.`);
      continue;
    }

    const employeeMatches = taskManagerEmployees.filter((employee) =>
      [employee.empId, employee.username].some(
        (value) => value?.trim().toLowerCase() === row.employeeId.toLowerCase(),
      ),
    );
    if (employeeMatches.length === 0) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): employee not found.`);
      continue;
    }
    if (employeeMatches.length > 1) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): employee identifier is ambiguous.`);
      continue;
    }
    const employee = employeeMatches[0];

    const assignment = await RosterAssignment.findOne({
      rosterId,
      rosterDate: {
        $gte: istDateStart(row.rosterDateKey),
        $lt: new Date(istDateStart(row.rosterDateKey).getTime() + 24 * 60 * 60_000),
      },
      employeeId: employee.id,
    });
    if (!assignment) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): assignment not found.`);
      continue;
    }

    const nextStatus = normalizeRosterStatus(row.rosterStatus);
    if (!nextStatus) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): unsupported roster status "${row.rosterStatus}".`);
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
