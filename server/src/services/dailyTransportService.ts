// import { DailyTransportRecord } from "../models/DailyTransportRecord";
// import { RosterAssignment, type RosterAssignmentStatus } from "../models/RosterAssignment";

// interface DailyTransportGroupFilter {
//   rosterId: unknown;
//   rosterDate: Date;
//   shiftId: unknown;
//   driverId: unknown;
//   cabId: unknown;
//   routeId: unknown;
// }

// const getIdString = (value: unknown): string => {
//   if (typeof value === "object" && value !== null && "_id" in value) {
//     return String((value as { _id: { toString(): string } })._id);
//   }
//   return String(value);
// };

// export const rebuildDailyTransportRecordForGroup = async (groupFilter: DailyTransportGroupFilter) => {
//   const recordFilter = {
//     rosterDate: groupFilter.rosterDate,
//     shiftId: groupFilter.shiftId,
//     driverId: groupFilter.driverId,
//     cabId: groupFilter.cabId,
//     routeId: groupFilter.routeId,
//   };
//   const assignments = await RosterAssignment.find({
//     ...groupFilter,
//     status: "ASSIGNED" as RosterAssignmentStatus,
//   }).sort({ pickupDateTime: 1 });

//   if (assignments.length === 0) {
//     await DailyTransportRecord.deleteOne(recordFilter);
//     return null;
//   }

//   const statusCounts = new Map<string, number>();
//   const employees = assignments.map((item) => {
//     statusCounts.set(item.transportStatus, (statusCounts.get(item.transportStatus) ?? 0) + 1);
//     return {
//       assignmentId: item._id,
//       employeeId: item.employeeId,
//       rosterStatus: item.rosterStatus,
//       transportStatus: item.transportStatus,
//       pickupStatus: item.pickupStatus,
//       dropStatus: item.dropStatus,
//       pickupOtpStatus: item.pickupOtpStatus,
//       dropOtpStatus: item.dropOtpStatus,
//       calledInformed: item.calledInformed,
//       exceptionReason: item.exceptionReason,
//       exceptionComment: item.exceptionComment,
//       pickupTimestamp: item.pickupTimestamp,
//       dropTimestamp: item.dropTimestamp,
//       ncnsTimestamp: item.ncnsTimestamp,
//     };
//   });

//   return DailyTransportRecord.findOneAndUpdate(
//     recordFilter,
//     {
//       rosterId: groupFilter.rosterId,
//       rosterDate: groupFilter.rosterDate,
//       shiftId: groupFilter.shiftId,
//       driverId: groupFilter.driverId,
//       cabId: groupFilter.cabId,
//       routeId: groupFilter.routeId,
//       employees,
//       statusCounts: Object.fromEntries(statusCounts),
//     },
//     { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
//   );
// };

// export const rebuildDailyTransportRecordForAssignment = async (assignmentId: string) => {
//   const assignment = await RosterAssignment.findById(assignmentId);
//   if (!assignment) return null;
//   return rebuildDailyTransportRecordForGroup({
//     rosterId: assignment.rosterId,
//     rosterDate: assignment.rosterDate,
//     shiftId: assignment.shiftId,
//     driverId: assignment.driverId,
//     cabId: assignment.cabId,
//     routeId: assignment.routeId,
//   });
// };

// export const listDailyTransportRecords = async (query: { rosterDate?: Date; page: number; limit: number }) => {
//   const filter: Record<string, unknown> = {};
//   if (query.rosterDate) filter.rosterDate = new Date(query.rosterDate.toISOString().slice(0, 10));
//   const skip = (query.page - 1) * query.limit;
//   const [items, total] = await Promise.all([
//     DailyTransportRecord.find(filter)
//       .populate("driverId")
//       .populate("cabId")
//       .populate("routeId")
//       .populate("shiftId")
//       .populate("employees.employeeId")
//       .sort({ rosterDate: -1, updatedAt: -1 })
//       .skip(skip)
//       .limit(query.limit),
//     DailyTransportRecord.countDocuments(filter),
//   ]);
//   return {
//     items: items.map((item) => ({
//       id: item._id.toString(),
//       rosterId: getIdString(item.rosterId),
//       rosterDate: item.rosterDate,
//       shift: item.shiftId,
//       driver: item.driverId,
//       cab: item.cabId,
//       route: item.routeId,
//       employees: item.employees,
//       statusCounts: item.statusCounts,
//       updatedAt: item.updatedAt,
//     })),
//     pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
//   };
// };





import { DailyTransportRecord } from "../models/DailyTransportRecord";
import { RosterAssignment, type RosterAssignmentStatus } from "../models/RosterAssignment";
import { Types } from "mongoose";
import { getTaskManagerEmployeesByIds } from "./employeeService";

interface DailyTransportGroupFilter {
  rosterId: Types.ObjectId | string;
  rosterDate: Date;
  shiftId: Types.ObjectId | string;
  driverId: Types.ObjectId | string;
  cabId: Types.ObjectId | string;
  routeId: Types.ObjectId | string;
}

const getIdString = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "_id" in value) {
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

export const rebuildDailyTransportRecordForGroup = async (groupFilter: DailyTransportGroupFilter) => {
  const recordFilter = {
    rosterDate: groupFilter.rosterDate,
    shiftId: toObjectId(groupFilter.shiftId),
    driverId: toObjectId(groupFilter.driverId),
    cabId: toObjectId(groupFilter.cabId),
    routeId: toObjectId(groupFilter.routeId),
  };

  const assignments = await RosterAssignment.find({
    rosterId: toObjectId(groupFilter.rosterId),
    rosterDate: groupFilter.rosterDate,
    shiftId: toObjectId(groupFilter.shiftId),
    driverId: toObjectId(groupFilter.driverId),
    cabId: toObjectId(groupFilter.cabId),
    routeId: toObjectId(groupFilter.routeId),
    status: "ASSIGNED" as RosterAssignmentStatus,
  }).sort({ pickupDateTime: 1 });

  if (assignments.length === 0) {
    await DailyTransportRecord.deleteOne(recordFilter);
    return null;
  }

  const statusCounts = new Map<string, number>();
  const employees = assignments.map((item) => {
    statusCounts.set(item.transportStatus, (statusCounts.get(item.transportStatus) ?? 0) + 1);
    return {
      assignmentId: item._id,
      employeeId: item.employeeId,
      rosterStatus: item.rosterStatus,
      transportStatus: item.transportStatus,
      pickupStatus: item.pickupStatus,
      dropStatus: item.dropStatus,
      pickupOtpStatus: item.pickupOtpStatus,
      dropOtpStatus: item.dropOtpStatus,
      calledInformed: item.calledInformed,
      exceptionReason: item.exceptionReason,
      exceptionComment: item.exceptionComment,
      pickupTimestamp: item.pickupTimestamp,
      dropTimestamp: item.dropTimestamp,
      ncnsTimestamp: item.ncnsTimestamp,
    };
  });

  return DailyTransportRecord.findOneAndUpdate(
    recordFilter,
    {
      rosterId: toObjectId(groupFilter.rosterId),
      rosterDate: groupFilter.rosterDate,
      shiftId: toObjectId(groupFilter.shiftId),
      driverId: toObjectId(groupFilter.driverId),
      cabId: toObjectId(groupFilter.cabId),
      routeId: toObjectId(groupFilter.routeId),
      employees,
      statusCounts: Object.fromEntries(statusCounts),
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
};

export const rebuildDailyTransportRecordForAssignment = async (assignmentId: string) => {
  const assignment = await RosterAssignment.findById(assignmentId);
  if (!assignment) return null;
  return rebuildDailyTransportRecordForGroup({
    rosterId: assignment.rosterId,
    rosterDate: assignment.rosterDate,
    shiftId: assignment.shiftId,
    driverId: assignment.driverId,
    cabId: assignment.cabId,
    routeId: assignment.routeId,
  });
};

export const listDailyTransportRecords = async (query: { rosterDate?: Date; page: number; limit: number }) => {
  const filter: Record<string, unknown> = {};
  if (query.rosterDate) {
    const date = new Date(query.rosterDate);
    date.setHours(0, 0, 0, 0);
    filter.rosterDate = date;
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    DailyTransportRecord.find(filter)
      .populate("driverId")
      .populate("cabId")
      .populate("routeId")
      .populate("shiftId")
      .sort({ rosterDate: -1, updatedAt: -1 })
      .skip(skip)
      .limit(query.limit),
    DailyTransportRecord.countDocuments(filter),
  ]);
  const employeeLookup = await getTaskManagerEmployeesByIds(
    items.flatMap((item) => item.employees.map((employee) => getIdString(employee.employeeId))),
  );

  return {
    items: items.map((item) => ({
      id: item._id.toString(),
      rosterId: getIdString(item.rosterId),
      rosterDate: item.rosterDate,
      shift: item.shiftId,
      driver: item.driverId,
      cab: item.cabId,
      route: item.routeId,
      employees: item.toObject().employees.map((employee) => {
        const employeeId = getIdString(employee.employeeId);
        return {
          ...employee,
          employeeId: employeeLookup.get(employeeId) ?? employeeId,
        };
      }),
      statusCounts: item.statusCounts,
      updatedAt: item.updatedAt,
    })),
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
};
