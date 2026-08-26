import { Shift } from "../models/Shift";
import { ApiError } from "../utils/apiError";
import type { CreateShiftInput, ListShiftsQuery, UpdateShiftInput } from "../validators/shiftSchemas";

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mapDuplicateShiftError = (error: unknown): ApiError | null => {
  if (typeof error !== "object" || error === null || (error as { code?: number }).code !== 11000) {
    return null;
  }

  const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
  if (keyValue.shiftCode) {
    return new ApiError(409, "Shift code already exists.", "SHIFT_CODE_ALREADY_EXISTS", {
      field: "shiftCode",
      value: keyValue.shiftCode,
    });
  }
  if (keyValue.shiftName) {
    return new ApiError(409, "Shift name already exists.", "SHIFT_NAME_ALREADY_EXISTS", {
      field: "shiftName",
      value: keyValue.shiftName,
    });
  }
  return new ApiError(409, "Duplicate shift value already exists.", "DUPLICATE_SHIFT_VALUE", keyValue);
};

export const buildShiftFilter = (query: ListShiftsQuery): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};
  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [{ shiftName: pattern }, { shiftCode: pattern }, { startTime: pattern }, { endTime: pattern }];
  }
  if (query.status) {
    filter.isActive = query.status === "active";
  }
  return filter;
};

export const listShifts = async (query: ListShiftsQuery) => {
  const filter = buildShiftFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Shift.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Shift.countDocuments(filter),
  ]);

  return {
    items: items.map((shift) => shift.toShift()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getShiftById = async (id: string) => {
  const shift = await Shift.findById(id);
  if (!shift) {
    throw new ApiError(404, "Shift not found.", "SHIFT_NOT_FOUND");
  }
  return shift.toShift();
};

export const createShift = async (input: CreateShiftInput) => {
  try {
    const shift = await Shift.create({
      shiftName: input.shiftName.trim(),
      shiftCode: input.shiftCode.trim(),
      startTime: input.startTime,
      endTime: input.endTime,
      isOvernight: input.isOvernight,
      isActive: input.isActive,
    });
    return shift.toShift();
  } catch (error) {
    const mappedError = mapDuplicateShiftError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateShift = async (id: string, input: UpdateShiftInput) => {
  const shift = await Shift.findById(id);
  if (!shift) {
    throw new ApiError(404, "Shift not found.", "SHIFT_NOT_FOUND");
  }

  if (input.shiftName !== undefined) shift.shiftName = input.shiftName.trim();
  if (input.shiftCode !== undefined) shift.shiftCode = input.shiftCode.trim();
  if (input.startTime !== undefined) shift.startTime = input.startTime;
  if (input.endTime !== undefined) shift.endTime = input.endTime;
  if (input.isOvernight !== undefined) shift.isOvernight = input.isOvernight;
  if (input.isActive !== undefined) shift.isActive = input.isActive;

  try {
    await shift.save();
    return shift.toShift();
  } catch (error) {
    const mappedError = mapDuplicateShiftError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateShiftStatus = async (id: string, isActive: boolean) => {
  const shift = await Shift.findById(id);
  if (!shift) {
    throw new ApiError(404, "Shift not found.", "SHIFT_NOT_FOUND");
  }
  shift.isActive = isActive;
  await shift.save();
  return shift.toShift();
};
