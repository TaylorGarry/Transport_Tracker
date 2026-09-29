import { RosterAssignment } from "../models/RosterAssignment";
import { TransportOtp } from "../models/TransportOtp";
import { EmployeeTransportEvent } from "../models/EmployeeTransportEvent";
import "../models/Employee";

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
  }

  const skip = (query.page - 1) * query.limit;
  const [assignments, total] = await Promise.all([
    RosterAssignment.find(filter)
      .populate("employeeId")
      .populate("driverId")
      .populate("cabId")
      .sort({ rosterDate: -1, pickupDateTime: 1 })
      .skip(skip)
      .limit(query.limit),
    RosterAssignment.countDocuments(filter),
  ]);

  const assignmentIds = assignments.map((assignment) => assignment._id);
  const verifiedOtps = assignmentIds.length
    ? await TransportOtp.find({ assignmentId: { $in: assignmentIds }, status: "VERIFIED" })
        .select("assignmentId tripType otpPurpose verifiedAt")
        .sort({ verifiedAt: -1 })
    : [];
  const verifiedEvents = assignmentIds.length
    ? await EmployeeTransportEvent.find({ assignmentId: { $in: assignmentIds }, eventType: "OTP_VERIFIED" })
        .select("assignmentId tripType details location createdAt")
        .sort({ createdAt: -1 })
    : [];

  const verifiedAtByKey = new Map<string, Date>();
  const locationByKey = new Map<string, { latitude?: number; longitude?: number; accuracy?: number; locationText?: string; address?: string }>();
  const eventsByTrip = new Map<string, typeof verifiedEvents>();
  const usedEventIds = new Set<string>();
  verifiedEvents.forEach((event) => {
    const key = `${event.assignmentId.toString()}:${event.tripType}`;
    const events = eventsByTrip.get(key) ?? [];
    events.push(event);
    eventsByTrip.set(key, events);
  });

  verifiedOtps.forEach((otp) => {
    if (!otp.verifiedAt) return;
    const key = `${otp.assignmentId.toString()}:${otp.tripType}:${otp.otpPurpose}`;
    if (!verifiedAtByKey.has(key)) verifiedAtByKey.set(key, otp.verifiedAt);

    const tripKey = `${otp.assignmentId.toString()}:${otp.tripType}`;
    const events = eventsByTrip.get(tripKey) ?? [];
    const matchingEvent = events.find((event) => {
      const purpose = (event.details as { otpPurpose?: string } | undefined)?.otpPurpose;
      return purpose === otp.otpPurpose && !usedEventIds.has(event._id.toString());
    }) ?? events
      .filter((event) => !usedEventIds.has(event._id.toString()))
      .sort((first, second) => Math.abs(new Date(first.createdAt ?? 0).getTime() - otp.verifiedAt!.getTime()) - Math.abs(new Date(second.createdAt ?? 0).getTime() - otp.verifiedAt!.getTime()))[0];

    if (matchingEvent) {
      usedEventIds.add(matchingEvent._id.toString());
      if (matchingEvent.location) locationByKey.set(key, matchingEvent.location);
    }
  });

  const items = assignments.map((assignment) => {
    const employee = assignment.employeeId as any;
    const driver = assignment.driverId as any;
    const cab = assignment.cabId as any;
    const assignmentId = assignment._id.toString();
    const verifiedAt = (tripType: "PICKUP" | "DROP", otpPurpose: "START" | "END") =>
      verifiedAtByKey.get(`${assignmentId}:${tripType}:${otpPurpose}`);
    const location = (tripType: "PICKUP" | "DROP", otpPurpose: "START" | "END") =>
      locationByKey.get(`${assignmentId}:${tripType}:${otpPurpose}`);

    return {
      id: assignmentId,
      rosterDate: assignment.rosterDate,
      employee: {
        id: getIdString(employee),
        employeeId: employee?.employeeId ?? "-",
        pseudoName: employee?.pseudoName ?? "-",
        name: employee?.name ?? "Unknown employee",
      },
      driverName: driver?.name ?? "-",
      cabNumber: cab?.cabNumber ?? "-",
      startPickupTime: verifiedAt("PICKUP", "START"),
      startPickupLocation: location("PICKUP", "START"),
      endPickupTime: verifiedAt("PICKUP", "END"),
      endPickupLocation: location("PICKUP", "END"),
      startDropTime: verifiedAt("DROP", "START"),
      startDropLocation: location("DROP", "START"),
      endDropTime: verifiedAt("DROP", "END"),
      endDropLocation: location("DROP", "END"),
    };
  });

  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
};
