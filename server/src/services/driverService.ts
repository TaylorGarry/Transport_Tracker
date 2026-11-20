import bcrypt from "bcryptjs";
import { ROLES } from "../constants/access";
import { User } from "../models/User";
import { ApiError } from "../utils/apiError";
import type { CreateDriverInput, ListDriversQuery, UpdateDriverInput } from "../validators/driverSchemas";

const normalizeOptional = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureDriver = async (id: string) => {
  const driver = await User.findById(id).select("+passwordHash");
  if (!driver) {
    throw new ApiError(404, "Driver not found.", "DRIVER_NOT_FOUND");
  }
  if (driver.role !== ROLES.DRIVER) {
    throw new ApiError(400, "The selected user is not a driver.", "INVALID_ROLE");
  }
  return driver;
};

export const listDrivers = async (query: ListDriversQuery) => {
  const filter: Record<string, unknown> = { role: ROLES.DRIVER };

  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [
      { name: pattern },
      { email: pattern },
      { vehicleNumber: pattern },
      { phone: pattern },
    ];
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
    items: items.map((driver) => driver.toAuthUser()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getDriverSummary = async () => {
  const driverFilter = { role: ROLES.DRIVER };
  const [total, active, inactive] = await Promise.all([
    User.countDocuments(driverFilter),
    User.countDocuments({ ...driverFilter, isActive: true }),
    User.countDocuments({ ...driverFilter, isActive: false }),
  ]);

  return { total, active, inactive };
};

export const getDriverById = async (id: string) => {
  const driver = await ensureDriver(id);
  return driver.toAuthUser();
};

export const createDriver = async (input: CreateDriverInput) => {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const driver = await User.create({
    vehicleNumber: input.vehicleNumber.trim(),
    name: input.name.trim(),
    email: input.email.toLowerCase(),
    phone: normalizeOptional(input.phone),
    passwordHash,
    role: ROLES.DRIVER,
    permissions: [],
    isActive: input.isActive,
  });

  return driver.toAuthUser();
};

export const updateDriver = async (id: string, input: UpdateDriverInput) => {
  const driver = await ensureDriver(id);

  if (input.vehicleNumber !== undefined) driver.vehicleNumber = normalizeOptional(input.vehicleNumber);
  if (input.name !== undefined) driver.name = input.name.trim();
  if (input.email !== undefined) driver.email = input.email.toLowerCase();
  if (input.phone !== undefined) driver.phone = normalizeOptional(input.phone);
  if (input.isActive !== undefined) driver.isActive = input.isActive;
  if (input.password !== undefined) {
    driver.passwordHash = await bcrypt.hash(input.password, 12);
    driver.passwordChangedAt = new Date();
  }

  driver.role = ROLES.DRIVER;
  driver.permissions = [];
  await driver.save();
  return driver.toAuthUser();
};

export const updateDriverStatus = async (id: string, isActive: boolean) => {
  const driver = await ensureDriver(id);
  driver.isActive = isActive;
  await driver.save();
  return driver.toAuthUser();
};

export const deleteDriver = async (id: string): Promise<void> => {
  const driver = await ensureDriver(id);
  await driver.deleteOne();
};
