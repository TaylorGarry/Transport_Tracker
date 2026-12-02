import { Cab } from "../models/Cab";
import { ApiError } from "../utils/apiError";
import type { CreateCabInput, ListCabsQuery, UpdateCabInput } from "../validators/cabSchemas";

const normalizeOptional = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mapDuplicateCabError = (error: unknown): ApiError | null => {
  if (typeof error !== "object" || error === null || (error as { code?: number }).code !== 11000) {
    return null;
  }

  const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
  if (keyValue.cabNumber) {
    return new ApiError(409, "Cab number already exists.", "CAB_NUMBER_ALREADY_EXISTS", {
      field: "cabNumber",
      value: keyValue.cabNumber,
    });
  }
  if (keyValue.registrationNumber) {
    return new ApiError(409, "Registration number already exists.", "CAB_REGISTRATION_ALREADY_EXISTS", {
      field: "registrationNumber",
      value: keyValue.registrationNumber,
    });
  }

  return new ApiError(409, "Duplicate cab value already exists.", "DUPLICATE_CAB_VALUE", keyValue);
};

export const buildCabFilter = (query: ListCabsQuery): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};
  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");
    filter.$or = [{ cabNumber: pattern }, { registrationNumber: pattern }];
  }
  if (query.status) {
    filter.isActive = query.status === "active";
  }
  return filter;
};

export const listCabs = async (query: ListCabsQuery) => {
  const filter = buildCabFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Cab.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Cab.countDocuments(filter),
  ]);

  return {
    items: items.map((cab) => cab.toCab()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getCabById = async (id: string) => {
  const cab = await Cab.findById(id);
  if (!cab) {
    throw new ApiError(404, "Cab not found.", "CAB_NOT_FOUND");
  }
  return cab.toCab();
};

export const createCab = async (input: CreateCabInput) => {
  try {
    const cab = await Cab.create({
      cabNumber: input.cabNumber.trim(),
      registrationNumber: input.registrationNumber.trim(),
      capacity: input.capacity,
      isActive: input.isActive,
    });
    return cab.toCab();
  } catch (error) {
    const mappedError = mapDuplicateCabError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateCab = async (id: string, input: UpdateCabInput) => {
  const cab = await Cab.findById(id);
  if (!cab) {
    throw new ApiError(404, "Cab not found.", "CAB_NOT_FOUND");
  }

  if (input.cabNumber !== undefined) cab.cabNumber = input.cabNumber.trim();
  if (input.registrationNumber !== undefined) cab.registrationNumber = input.registrationNumber.trim();
  if (input.capacity !== undefined) cab.capacity = input.capacity;
  if (input.isActive !== undefined) cab.isActive = input.isActive;

  try {
    await cab.save();
    return cab.toCab();
  } catch (error) {
    const mappedError = mapDuplicateCabError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateCabStatus = async (id: string, isActive: boolean) => {
  const cab = await Cab.findById(id);
  if (!cab) {
    throw new ApiError(404, "Cab not found.", "CAB_NOT_FOUND");
  }
  cab.isActive = isActive;
  await cab.save();
  return cab.toCab();
};

export const deleteCab = async (id: string) => {
  const deletedCab = await Cab.findByIdAndDelete(id);

  if (!deletedCab) {
    throw new Error("Cab not found.");
  }

  return deletedCab;
};