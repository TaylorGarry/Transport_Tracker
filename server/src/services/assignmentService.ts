import { Cab } from "../models/Cab";
import { EmployeeAssignment } from "../models/EmployeeAssignment";
import { TransportRoute } from "../models/TransportRoute";
import { ApiError } from "../utils/apiError";
import {
  ensureTaskManagerEmployee,
  getTaskManagerEmployeesByIds,
  type TaskManagerEmployeeRecord,
} from "./employeeService";
import type {
  CreateAssignmentInput,
  ListAssignmentsQuery,
  UpdateAssignmentInput,
} from "../validators/assignmentSchemas";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const mapDuplicateAssignmentError = (error: unknown): ApiError | null => {
  if (typeof error !== "object" || error === null || (error as { code?: number }).code !== 11000) {
    return null;
  }

  const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
  if (keyValue.employee) {
    return new ApiError(409, "Employee already has an assignment.", "EMPLOYEE_ALREADY_ASSIGNED", {
      field: "employeeId",
      value: keyValue.employee,
    });
  }

  return new ApiError(409, "Duplicate assignment value already exists.", "DUPLICATE_ASSIGNMENT_VALUE", keyValue);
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

const serializeRoute = (route: unknown) =>
  isRecord(route) && typeof route.toTransportRoute === "function" ? route.toTransportRoute() : route;

const serializeCab = (cab: unknown) =>
  isRecord(cab) && typeof cab.toCab === "function" ? cab.toCab() : cab;

const serializeAssignment = (
  assignment: {
  _id: { toString(): string };
  employee: unknown;
  route: unknown;
  cab: unknown;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
},
  employee?: TaskManagerEmployeeRecord,
) => ({
  id: assignment._id.toString(),
  employee: employee ?? {
    id: String(assignment.employee),
    _id: String(assignment.employee),
    name: "Unknown employee",
    accountType: "employee",
    isActive: false,
  },
  route: serializeRoute(assignment.route),
  cab: serializeCab(assignment.cab),
  isActive: assignment.isActive,
  createdAt: assignment.createdAt,
  updatedAt: assignment.updatedAt,
});

const withRelations = () =>
  EmployeeAssignment.find()
    .populate("route")
    .populate("cab")
    .sort({ createdAt: -1 });

const countActiveCabAssignments = async (cabId: string, ignoreAssignmentId?: string) => {
  const query = EmployeeAssignment.find({ cab: cabId });
  if (ignoreAssignmentId) {
    query.where({ _id: { $ne: ignoreAssignmentId } });
  }
  const assignments = await query;
  const employeeLookup = await getTaskManagerEmployeesByIds(
    assignments.map((assignment) => String(assignment.employee)),
  );
  return assignments.filter((assignment) => {
    return employeeLookup.get(String(assignment.employee))?.isActive ?? true;
  }).length;
};

const validateCapacity = async (cabId: string, ignoreAssignmentId?: string) => {
  const cab = await ensureCab(cabId);
  const activeAssignments = await countActiveCabAssignments(cabId, ignoreAssignmentId);
  if (activeAssignments >= cab.capacity) {
    throw new ApiError(
      400,
      `Cab capacity exceeded. ${cab.cabNumber} can hold only ${cab.capacity} active employees.`,
      "CAB_CAPACITY_EXCEEDED",
      { cabId, capacity: cab.capacity, activeAssignments },
    );
  }
};

export const listAssignments = async (query: ListAssignmentsQuery) => {
  const assignments = await withRelations();
  const employeeLookup = await getTaskManagerEmployeesByIds(
    assignments.map((assignment) => String(assignment.employee)),
  );
  const normalizedSearch = query.search?.trim().toLowerCase();
  const filtered = normalizedSearch
    ? assignments.filter((assignment) => {
        const employee = employeeLookup.get(String(assignment.employee));
        const route = serializeRoute(assignment.route) as { routeName?: string; routeCode?: string } | undefined;
        const cab = serializeCab(assignment.cab) as { cabNumber?: string; registrationNumber?: string } | undefined;
        return (
          employee?.name.toLowerCase().includes(normalizedSearch) ||
          employee?.empId?.toLowerCase().includes(normalizedSearch) ||
          employee?.username?.toLowerCase().includes(normalizedSearch) ||
          employee?.pseudoName?.toLowerCase().includes(normalizedSearch) ||
          route?.routeName?.toLowerCase().includes(normalizedSearch) ||
          route?.routeCode?.toLowerCase().includes(normalizedSearch) ||
          cab?.cabNumber?.toLowerCase().includes(normalizedSearch) ||
          cab?.registrationNumber?.toLowerCase().includes(normalizedSearch)
        );
      })
    : assignments;

  const statusFiltered = query.status
    ? filtered.filter((assignment) => assignment.isActive === (query.status === "active"))
    : filtered;

  const total = statusFiltered.length;
  const skip = (query.page - 1) * query.limit;
  const paginated = statusFiltered
    .slice(skip, skip + query.limit)
    .map((assignment) => serializeAssignment(assignment, employeeLookup.get(String(assignment.employee))));

  return {
    items: paginated,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getAssignmentById = async (id: string) => {
  const assignment = await EmployeeAssignment.findById(id).populate("route").populate("cab");
  if (!assignment) {
    throw new ApiError(404, "Assignment not found.", "ASSIGNMENT_NOT_FOUND");
  }
  const employee = (await getTaskManagerEmployeesByIds([String(assignment.employee)])).get(String(assignment.employee));
  return serializeAssignment(assignment as any, employee);
};

export const createAssignment = async (input: CreateAssignmentInput) => {
  const employee = await ensureTaskManagerEmployee(input.employeeId);
  await ensureRoute(input.routeId);
  await validateCapacity(input.cabId);

  try {
    const assignment = await EmployeeAssignment.create({
      employee: employee.id,
      route: input.routeId,
      cab: input.cabId,
      isActive: input.isActive,
    });
    const populated = await EmployeeAssignment.findById(assignment._id).populate("route").populate("cab");
    return serializeAssignment(populated as any, employee);
  } catch (error) {
    const mappedError = mapDuplicateAssignmentError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateAssignment = async (id: string, input: UpdateAssignmentInput) => {
  const assignment = await EmployeeAssignment.findById(id);
  if (!assignment) {
    throw new ApiError(404, "Assignment not found.", "ASSIGNMENT_NOT_FOUND");
  }

  const nextEmployeeId = input.employeeId ?? assignment.employee.toString();
  const nextRouteId = input.routeId ?? assignment.route.toString();
  const nextCabId = input.cabId ?? assignment.cab.toString();

  const employee = input.employeeId !== undefined && nextEmployeeId !== assignment.employee.toString()
    ? await ensureTaskManagerEmployee(nextEmployeeId)
    : (await getTaskManagerEmployeesByIds([nextEmployeeId])).get(nextEmployeeId);
  await ensureRoute(nextRouteId);
  await validateCapacity(nextCabId, assignment._id.toString());

  if (input.employeeId !== undefined) assignment.employee = nextEmployeeId as never;
  if (input.routeId !== undefined) assignment.route = nextRouteId as never;
  if (input.cabId !== undefined) assignment.cab = nextCabId as never;
  if (input.isActive !== undefined) assignment.isActive = input.isActive;

  try {
    await assignment.save();
    const populated = await EmployeeAssignment.findById(assignment._id).populate("route").populate("cab");
    return serializeAssignment(populated as any, employee);
  } catch (error) {
    const mappedError = mapDuplicateAssignmentError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const deleteAssignment = async (id: string): Promise<void> => {
  const assignment = await EmployeeAssignment.findById(id);
  if (!assignment) {
    throw new ApiError(404, "Assignment not found.", "ASSIGNMENT_NOT_FOUND");
  }
  await assignment.deleteOne();
};
