import { RosterAssignment } from "../models/RosterAssignment";
import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
import { WeeklyRoster } from "../models/WeeklyRoster";
import { getTaskManagerEmployeesByIds } from "./employeeService";

const getIdString = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "_id" in value) return String((value as { _id: unknown })._id);
  return String(value);
};

export const listTransportTimeline = async (query: { rosterDate?: Date | string; page: number; limit: number }) => {
  const filter: Record<string, unknown> = { status: "ASSIGNED" };
  if (query.rosterDate) {
    const rosterDate = query.rosterDate instanceof Date ? query.rosterDate : new Date(query.rosterDate);
    const start = new Date(rosterDate.getFullYear(), rosterDate.getMonth(), rosterDate.getDate());
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    filter.rosterDate = { $gte: start, $lt: end };

    const publishedRosters = await WeeklyRoster.find({
      status: "PUBLISHED",
      weekStartDate: { $lt: end },
      weekEndDate: { $gte: start },
    }).select("_id");
    filter.rosterId = { $in: publishedRosters.map((roster) => roster._id) };
  }

  const skip = (query.page - 1) * query.limit;
  const [assignments, total] = await Promise.all([
    RosterAssignment.find(filter)
      .populate("driverId")
      .populate("cabId")
      .sort({ rosterDate: -1, pickupDateTime: 1 })
      .skip(skip)
      .limit(query.limit),
    RosterAssignment.countDocuments(filter),
  ]);
  const employeeLookup = await getTaskManagerEmployeesByIds(
    assignments.map((assignment) => getIdString(assignment.employeeId)),
  );

  const assignmentIds = assignments.map((assignment) => assignment._id);
  const qrEvents = assignmentIds.length
    ? await EmployeeTransportEvent.find({ assignmentId: { $in: assignmentIds }, eventType: { $in: ["PICKUP_QR_SCANNED", "END_PICKUP_QR_SCANNED", "DROP_QR_SCANNED", "END_DROP_QR_SCANNED"] } })
        .select("assignmentId eventType details location createdAt")
        .sort({ createdAt: -1 })
    : [];

  const verifiedAtByKey = new Map<string, Date>();
  const locationByKey = new Map<string, { latitude?: number; longitude?: number; accuracy?: number; locationText?: string; address?: string }>();
  const driverLocationByKey = new Map<string, { latitude?: number; longitude?: number; accuracy?: number; locationText?: string; address?: string }>();
  const stageKey: Record<string, string> = {
    START_PICKUP: "PICKUP:START",
    END_PICKUP: "PICKUP:END",
    START_DROP: "DROP:START",
    END_DROP: "DROP:END",
  };
  qrEvents.forEach((event) => {
    const qrData = (event.details as { qrData?: { stage?: string; status?: string; scannedAt?: string; employeeLocation?: { latitude?: number; longitude?: number; accuracy?: number; locationText?: string; address?: string }; driverLocation?: { latitude?: number; longitude?: number; accuracy?: number; locationText?: string; address?: string } } } | undefined)?.qrData;
    const stage = qrData?.stage;
    if (!stage || !stageKey[stage]) return;
    const key = `${event.assignmentId.toString()}:${stageKey[stage]}`;
    if (!verifiedAtByKey.has(key)) {
      if (qrData?.status === "NA") {
        locationByKey.set(key, { locationText: "NA", address: "NA" });
        return;
      }
      verifiedAtByKey.set(key, new Date(qrData?.scannedAt ?? event.createdAt ?? Date.now()));
      const employeeLocation = qrData?.employeeLocation ?? event.location;
      if (employeeLocation) locationByKey.set(key, employeeLocation);
      if (qrData?.driverLocation) driverLocationByKey.set(key, qrData.driverLocation);
    }
  });
  const items = assignments.map((assignment) => {
    const employeeId = getIdString(assignment.employeeId);
    const employee = employeeLookup.get(employeeId);
    const driver = assignment.driverId as any;
    const cab = assignment.cabId as any;
    const assignmentId = assignment._id.toString();
    const verifiedAt = (tripType: "PICKUP" | "DROP", stage: "START" | "END") =>
      verifiedAtByKey.get(`${assignmentId}:${tripType}:${stage}`);
    const location = (tripType: "PICKUP" | "DROP", stage: "START" | "END") =>
      locationByKey.get(`${assignmentId}:${tripType}:${stage}`);
    const driverLocation = (tripType: "PICKUP" | "DROP", stage: "START" | "END") =>
      driverLocationByKey.get(`${assignmentId}:${tripType}:${stage}`);

    return {
      id: assignmentId,
      rosterDate: assignment.rosterDate,
      employee: {
        id: employee?.id ?? employeeId,
        employeeId: employee?.empId ?? "-",
        empId: employee?.empId,
        pseudoName: employee?.pseudoName ?? "-",
        name: employee?.name ?? "Unknown employee",
      },
      driverName: driver?.name ?? "-",
      cabNumber: cab?.cabNumber ?? "-",
      startPickupTime: verifiedAt("PICKUP", "START"),
      startPickupLocation: location("PICKUP", "START"),
      startPickupDriverLocation: driverLocation("PICKUP", "START"),
      endPickupTime: verifiedAt("PICKUP", "END"),
      endPickupLocation: location("PICKUP", "END"),
      endPickupDriverLocation: driverLocation("PICKUP", "END"),
      startDropTime: verifiedAt("DROP", "START"),
      startDropLocation: location("DROP", "START"),
      startDropDriverLocation: driverLocation("DROP", "START"),
      endDropTime: verifiedAt("DROP", "END"),
      endDropLocation: location("DROP", "END"),
      endDropDriverLocation: driverLocation("DROP", "END"),
    };
  });

  // Multiple roster assignments can exist for the same employee on a date.
  // Keep the row with the most verified timeline events so an empty duplicate
  // does not appear beside the employee's populated row.
  const timelineFields = ["startPickupTime", "endPickupTime", "startDropTime", "endDropTime"] as const;
  const uniqueItems = new Map<string, (typeof items)[number]>();
  items.forEach((item) => {
    const existing = uniqueItems.get(item.employee.id);
    const completeness = (candidate: (typeof items)[number]) =>
      timelineFields.reduce((count, field) => count + (candidate[field] ? 1 : 0), 0);
    if (!existing || completeness(item) > completeness(existing)) uniqueItems.set(item.employee.id, item);
  });
  const deduplicatedItems = [...uniqueItems.values()];
  const deduplicatedTotal = Math.max(0, total - (items.length - deduplicatedItems.length));

  return {
    items: deduplicatedItems,
    pagination: { page: query.page, limit: query.limit, total: deduplicatedTotal, pages: Math.ceil(deduplicatedTotal / query.limit) },
  };
};
