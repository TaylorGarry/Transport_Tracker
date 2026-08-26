import { EmailLog, type RosterEmailType } from "../models/EmailLog";
import { RosterAssignment } from "../models/RosterAssignment";
import { sendEmail } from "./emailService";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const getIdString = (value: unknown): string => (isRecord(value) && "_id" in value ? String((value as { _id: unknown })._id) : String(value));

const formatDate = (value: Date | string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" });
const formatDateTime = (value: Date | string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const buildRosterEmail = (assignment: any, type: RosterEmailType) => {
  const employee = assignment.employeeId;
  const driver = assignment.driverId;
  const cab = assignment.cabId;
  const route = assignment.routeId;
  const shift = assignment.shiftId;
  return {
    to: String(employee.email),
    subject: type === "ROSTER_UPDATED" ? "Updated transport roster" : "Your transport roster",
    text: [
      `Hello ${employee.name},`,
      "",
      `Roster date: ${formatDate(assignment.rosterDate)}`,
      `Roster status: ${assignment.rosterStatus}`,
      `Transport status: ${assignment.transportStatus}`,
      `Shift: ${shift.shiftName} (${shift.shiftCode})`,
      `Cab: ${cab.cabNumber}`,
      `Driver: ${driver.name}${driver.phone ? ` (${driver.phone})` : ""}`,
      `Route: ${route.routeName} (${route.routeCode})`,
      `Pickup: ${assignment.pickupLocation} at ${formatDateTime(assignment.pickupDateTime)}`,
      `Drop: ${assignment.dropLocation} at ${formatDateTime(assignment.dropDateTime)}`,
      assignment.transportInstructions ? `Instructions: ${assignment.transportInstructions}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
};

export const sendRosterEmailForAssignment = async (assignmentId: string, type: RosterEmailType) => {
  const assignment = await RosterAssignment.findById(assignmentId)
    .populate("employeeId")
    .populate("driverId")
    .populate("cabId")
    .populate("routeId")
    .populate("shiftId");
  if (!assignment) return null;
  const email = buildRosterEmail(assignment, type);
  const log = await EmailLog.create({
    employeeId: getIdString(assignment.employeeId),
    rosterId: assignment.rosterId,
    assignmentId: assignment._id,
    recipient: email.to,
    type,
    status: "PENDING",
  });
  try {
    await sendEmail(email);
    log.status = "SENT";
    log.sentAt = new Date();
  } catch (error) {
    log.status = "FAILED";
    log.failureReason = error instanceof Error ? error.message : "Email failed.";
  }
  await log.save();
  return log;
};

export const sendRosterEmails = async (rosterId: string, type: RosterEmailType = "ROSTER_PUBLISHED") => {
  const assignments = await RosterAssignment.find({ rosterId, status: "ASSIGNED" });
  await Promise.all(assignments.map((assignment) => sendRosterEmailForAssignment(assignment._id.toString(), type)));
};

export const listEmailLogs = async (query: { rosterId?: string; status?: string; page: number; limit: number }) => {
  const filter: Record<string, unknown> = {};
  if (query.rosterId) filter.rosterId = query.rosterId;
  if (query.status) filter.status = query.status;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    EmailLog.find(filter).populate("employeeId").populate("assignmentId").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    EmailLog.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
};

export const retryEmailLog = async (id: string) => {
  const log = await EmailLog.findById(id);
  if (!log) return null;
  return sendRosterEmailForAssignment(log.assignmentId.toString(), log.type);
};
