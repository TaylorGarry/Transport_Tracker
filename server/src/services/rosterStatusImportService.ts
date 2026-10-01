// import { Employee } from "../models/Employee";
// import { RosterAssignment } from "../models/RosterAssignment";
// import { WeeklyRoster } from "../models/WeeklyRoster";
// import type { AuthUser } from "../models/User";
// import { ApiError } from "../utils/apiError";
// import { logAudit } from "./auditService";
// import { rebuildDailyTransportRecordForAssignment } from "./dailyTransportService";
// import { deriveInitialTransportState, normalizeRosterStatus } from "./transportRules";
// import type { RosterStatusImportInput } from "../validators/rosterStatusImportSchemas";

// const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// const exactRegex = (value: string): RegExp => new RegExp(`^${escapeRegExp(value.trim())}$`, "i");

// const toDateOnly = (value: Date | string): Date => {
//   const date = new Date(value);
//   return new Date(date.getFullYear(), date.getMonth(), date.getDate());
// };

// const rosterWeekContainsDate = (weekStart: Date, weekEnd: Date, rosterDate: Date): boolean => {
//   const candidate = toDateOnly(rosterDate).getTime();
//   return candidate >= toDateOnly(weekStart).getTime() && candidate <= toDateOnly(weekEnd).getTime();
// };

// export const importRosterStatuses = async (rosterId: string, input: RosterStatusImportInput, actor: AuthUser, ip?: string) => {
//   const roster = await WeeklyRoster.findById(rosterId);
//   if (!roster) {
//     throw new ApiError(404, "Roster not found.", "ROSTER_NOT_FOUND");
//   }

//   const dedupedRows = new Map<string, { employeeId: string; rosterDate: Date; rosterStatus: string }>();
//   input.rows.forEach((row) => {
//     const rosterStatus = normalizeRosterStatus(String(row.rosterStatus)) ?? String(row.rosterStatus).trim().toUpperCase();
//     const normalizedRow = {
//       employeeId: row.employeeId.trim(),
//       rosterDate: toDateOnly(row.rosterDate),
//       rosterStatus,
//     };
//     dedupedRows.set(`${normalizedRow.employeeId}|${normalizedRow.rosterDate.toISOString().slice(0, 10)}`, normalizedRow);
//   });

//   const issues: string[] = [];
//   const updatedAssignmentIds: string[] = [];
//   let matchedRows = 0;

//   for (const row of dedupedRows.values()) {
//     if (!rosterWeekContainsDate(roster.weekStartDate, roster.weekEndDate, row.rosterDate)) {
//       issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): date is outside the roster week.`);
//       continue;
//     }

//     const employee = await Employee.findOne({ employeeId: exactRegex(row.employeeId), isActive: true });
//     if (!employee) {
//       issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): employee not found.`);
//       continue;
//     }

//     const assignment = await RosterAssignment.findOne({
//       rosterId,
//       rosterDate: row.rosterDate,
//       employeeId: employee._id,
//     });
//     if (!assignment) {
//       issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): assignment not found.`);
//       continue;
//     }

//     const nextStatus = normalizeRosterStatus(row.rosterStatus);
//     if (!nextStatus) {
//       issues.push(`${row.employeeId} (${row.rosterDate.toISOString().slice(0, 10)}): unsupported roster status "${row.rosterStatus}".`);
//       continue;
//     }

//     assignment.rosterStatus = nextStatus;
//     if (!assignment.originalRosterStatus) {
//       assignment.originalRosterStatus = nextStatus;
//     }
//     assignment.rosterStatusImported = true;
//     Object.assign(assignment, deriveInitialTransportState(nextStatus));
//     await assignment.save();
//     updatedAssignmentIds.push(assignment._id.toString());
//     matchedRows += 1;
//   }

//   await Promise.all(updatedAssignmentIds.map((assignmentId) => rebuildDailyTransportRecordForAssignment(assignmentId)));

//   await logAudit({
//     actor,
//     action: "ROSTER_STATUS_IMPORT",
//     entity: "WeeklyRoster",
//     entityId: rosterId,
//     newValue: {
//       sourceFileName: input.sourceFileName ?? "",
//       totalRows: input.rows.length,
//       uniqueRows: dedupedRows.size,
//       matchedRows,
//       updatedAssignments: updatedAssignmentIds.length,
//       issues,
//     },
//     ip,
//   });

//   return {
//     rosterId,
//     sourceFileName: input.sourceFileName ?? "",
//     totalRows: input.rows.length,
//     uniqueRows: dedupedRows.size,
//     matchedRows,
//     updatedAssignments: updatedAssignmentIds.length,
//     skippedRows: dedupedRows.size - matchedRows,
//     issues,
//   };
// };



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

  for (const row of dedupedRows.values()) {
    if (!rosterWeekContainsDate(roster.weekStartDate, roster.weekEndDate, row.rosterDateKey)) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): date is outside the roster week.`);
      continue;
    }

    const employee = await Employee.findOne({ employeeId: exactRegex(row.employeeId), isActive: true });
    if (!employee) {
      issues.push(`${row.employeeId} (${row.rosterDateKey}): employee not found.`);
      continue;
    }

    const assignment = await RosterAssignment.findOne({
      rosterId,
      rosterDate: {
        $gte: istDateStart(row.rosterDateKey),
        $lt: new Date(istDateStart(row.rosterDateKey).getTime() + 24 * 60 * 60_000),
      },
      employeeId: employee._id,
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
