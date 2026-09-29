import bcrypt from "bcryptjs";
import { ROLES } from "../constants/access";
import { Employee } from "../models/Employee";
import { User } from "../models/User";
import { ApiError } from "../utils/apiError";
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from "../validators/userSchemas";

const normalizeOptional = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const normalizeEmail = (value: string): string => value.replace(/\\@/g, "@").trim().toLowerCase();

export const listUsers = async (query: ListUsersQuery) => {
  const filter: Record<string, unknown> = {};
  if (query.search) {
    filter.$or = [
      { name: new RegExp(query.search, "i") },
      { email: new RegExp(query.search, "i") },
      { employeeId: new RegExp(query.search, "i") },
    ];
  }
  if (query.role) {
    filter.role = query.role;
  }
  if (query.status) {
    filter.isActive = query.status === "active";
  }

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    User.countDocuments(filter),
  ]);

  return {
    items: items.map((user) => user.toAuthUser()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getUserById = async (id: string) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  return user.toAuthUser();
};

export const createUser = async (input: CreateUserInput) => {
  if (input.role === ROLES.EMPLOYEE && !normalizeOptional(input.employeeId)) {
    throw new ApiError(400, "Employee ID is required for employee accounts.", "EMPLOYEE_ID_REQUIRED");
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  const permissions = input.role === ROLES.TRANSPORT_MANAGER ? input.permissions : [];
  const email = normalizeEmail(input.email);

  const user = await User.create({
    employeeId: normalizeOptional(input.employeeId),
    name: input.name,
    email,
    phone: normalizeOptional(input.phone),
    passwordHash,
    role: input.role,
    permissions,
    isActive: input.isActive,
  });

  if (user.employeeId) {
    await Employee.updateMany(
      { employeeId: user.employeeId },
      { $set: { email } },
    );
  }

  return user.toAuthUser();
};

export const updateUser = async (id: string, input: UpdateUserInput) => {
  const user = await User.findById(id).select("+passwordHash");
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }

  if (input.employeeId !== undefined) user.employeeId = normalizeOptional(input.employeeId);
  if (input.name !== undefined) user.name = input.name;
  const email = input.email !== undefined ? normalizeEmail(input.email) : undefined;
  if (email !== undefined) user.email = email;
  if (input.phone !== undefined) user.phone = normalizeOptional(input.phone);
  if (input.role !== undefined) user.role = input.role;
  if (input.permissions !== undefined) {
    user.permissions = user.role === ROLES.TRANSPORT_MANAGER ? input.permissions : [];
  }
  if (input.isActive !== undefined) user.isActive = input.isActive;
  if (input.password !== undefined) {
    user.passwordHash = await bcrypt.hash(input.password, 12);
    user.passwordChangedAt = new Date();
  }
  if (user.role === ROLES.EMPLOYEE && !normalizeOptional(user.employeeId)) {
    throw new ApiError(400, "Employee ID is required for employee accounts.", "EMPLOYEE_ID_REQUIRED");
  }
  if (user.role !== ROLES.TRANSPORT_MANAGER) {
    user.permissions = [];
  }

  await user.save();
  if (email !== undefined && user.employeeId) {
    await Employee.updateMany(
      { employeeId: user.employeeId },
      { $set: { email } },
    );
  }
  return user.toAuthUser();
};

export const updateUserStatus = async (id: string, isActive: boolean) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  user.isActive = isActive;
  await user.save();
  return user.toAuthUser();
};

export const deleteUser = async (id: string): Promise<void> => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  await user.deleteOne();
};

export const updateUserPermissions = async (id: string, permissions: CreateUserInput["permissions"]) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  if (user.role !== ROLES.TRANSPORT_MANAGER) {
    throw new ApiError(400, "Only Transport Managers can receive custom permissions.", "INVALID_ROLE");
  }
  user.permissions = permissions;
  await user.save();
  return user.toAuthUser();
};
