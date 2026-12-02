import bcrypt from "bcryptjs";
import { ROLES } from "../constants/access";
import { User } from "../models/User";
import { Cab } from "../models/Cab";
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

const serializeDriver = async (driver: Awaited<ReturnType<typeof ensureDriver>>) => {
  const cab = driver.cabId ? await Cab.findById(driver.cabId).select("cabNumber").lean() : null;
  return { ...driver.toAuthUser(), vehicleNumber: cab?.cabNumber };
};

export const listDrivers = async (query: ListDriversQuery) => {
  const filter: Record<string, unknown> = { role: ROLES.DRIVER };

  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    const matchingCabs = await Cab.find({ cabNumber: pattern }).select("_id").lean();
    filter.$or = [
      { name: pattern },
      { email: pattern },
      { phone: pattern },
      { cabId: { $in: matchingCabs.map((cab) => cab._id) } },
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
    items: await Promise.all(items.map(serializeDriver)),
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
  return serializeDriver(driver);
};

export const createDriver = async (input: CreateDriverInput) => {
  const cab = await Cab.findOne({ _id: input.cabId, isActive: true });
  if (!cab) throw new ApiError(400, "Selected cab is unavailable. Please choose an active cab.", "CAB_NOT_AVAILABLE");
  const passwordHash = await bcrypt.hash(input.password, 12);
  const driver = await User.create({
    cabId: cab._id,
    name: input.name.trim(),
    email: input.email.toLowerCase(),
    phone: normalizeOptional(input.phone),
    passwordHash,
    role: ROLES.DRIVER,
    permissions: [],
    isActive: input.isActive,
  });

  return { ...driver.toAuthUser(), vehicleNumber: cab.cabNumber };
};

export const updateDriver = async (id: string, input: UpdateDriverInput) => {
  const driver = await ensureDriver(id);

  if (input.cabId !== undefined) {
    const cab = await Cab.findById(input.cabId);
    if (!cab || (!cab.isActive && driver.cabId?.toString() !== input.cabId)) {
      throw new ApiError(400, "Selected cab is unavailable. Please choose an active cab.", "CAB_NOT_AVAILABLE");
    }
    driver.cabId = cab._id;
  }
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
  return serializeDriver(driver);
};

export const updateDriverStatus = async (id: string, isActive: boolean) => {
  const driver = await ensureDriver(id);
  driver.isActive = isActive;
  await driver.save();
  return serializeDriver(driver);
};

export const deleteDriver = async (id: string): Promise<void> => {
  const driver = await ensureDriver(id);
  await driver.deleteOne();
};
