import { Employee } from "../models/Employee";
import { User } from "../models/User";
import { ApiError } from "../utils/apiError";
import type {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from "../validators/employeeSchemas";

const normalizeOptional = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const normalizeEmail = (value: string): string => value.replace(/\\@/g, "@").trim().toLowerCase();

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mapDuplicateEmployeeError = (error: unknown): ApiError | null => {
  if (typeof error !== "object" || error === null || (error as { code?: number }).code !== 11000) {
    return null;
  }

  const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
  if (keyValue.employeeId) {
    return new ApiError(409, "Employee ID already exists.", "EMPLOYEE_ID_ALREADY_EXISTS", {
      field: "employeeId",
      value: keyValue.employeeId,
    });
  }
  if (keyValue.pseudoName) {
    return new ApiError(409, "Pseudo name already exists.", "PSEUDO_NAME_ALREADY_EXISTS", {
      field: "pseudoName",
      value: keyValue.pseudoName,
    });
  }

  return new ApiError(409, "Duplicate employee value already exists.", "DUPLICATE_EMPLOYEE_VALUE", keyValue);
};

export const buildEmployeeFilter = (query: ListEmployeesQuery): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};

  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [
      { employeeId: pattern },
      { pseudoName: pattern },
      { name: pattern },
      { email: pattern },
      { phone: pattern },
      { department: pattern },
      { designation: pattern },
    ];
  }

  if (query.status) {
    filter.isActive = query.status === "active";
  }

  return filter;
};

export const listEmployees = async (query: ListEmployeesQuery) => {
  const filter = buildEmployeeFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Employee.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Employee.countDocuments(filter),
  ]);

  return {
    items: items.map((employee) => employee.toEmployee()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getEmployeeById = async (id: string) => {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  return employee.toEmployee();
};

export const createEmployee = async (input: CreateEmployeeInput) => {
  try {
    const email = normalizeEmail(input.email);
    const employee = await Employee.create({
      employeeId: input.employeeId.trim(),
      pseudoName: input.pseudoName.trim(),
      name: input.name.trim(),
      email,
      phone: normalizeOptional(input.phone),
      department: normalizeOptional(input.department),
      designation: normalizeOptional(input.designation),
      isActive: input.isActive,
    });

    await User.updateMany(
      { employeeId: employee.employeeId },
      { $set: { email } },
    );

    return employee.toEmployee();
  } catch (error) {
    const mappedError = mapDuplicateEmployeeError(error);
    if (mappedError) {
      throw mappedError;
    }
    throw error;
  }
};

export const updateEmployee = async (id: string, input: UpdateEmployeeInput) => {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }

  if (input.employeeId !== undefined) employee.employeeId = input.employeeId.trim();
  if (input.pseudoName !== undefined) employee.pseudoName = input.pseudoName.trim();
  if (input.name !== undefined) employee.name = input.name.trim();
  const email = input.email !== undefined ? normalizeEmail(input.email) : undefined;
  if (email !== undefined) employee.email = email;
  if (input.phone !== undefined) employee.phone = normalizeOptional(input.phone);
  if (input.department !== undefined) employee.department = normalizeOptional(input.department);
  if (input.designation !== undefined) employee.designation = normalizeOptional(input.designation);
  if (input.isActive !== undefined) employee.isActive = input.isActive;

  try {
    await employee.save();
    if (email !== undefined) {
      await User.updateMany(
        { employeeId: employee.employeeId },
        { $set: { email } },
      );
    }
    return employee.toEmployee();
  } catch (error) {
    const mappedError = mapDuplicateEmployeeError(error);
    if (mappedError) {
      throw mappedError;
    }
    throw error;
  }
};

export const updateEmployeeStatus = async (id: string, isActive: boolean) => {
  const employee = await Employee.findById(id);
  if (!employee) {
    throw new ApiError(404, "Employee not found.", "EMPLOYEE_NOT_FOUND");
  }
  employee.isActive = isActive;
  await employee.save();
  return employee.toEmployee();
};
