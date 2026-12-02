import { TransportRoute } from "../models/TransportRoute";
import { ApiError } from "../utils/apiError";
import type { CreateRouteInput, ListRoutesQuery, UpdateRouteInput } from "../validators/routeSchemas";

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const mapDuplicateRouteError = (error: unknown): ApiError | null => {
  if (
    typeof error !== "object" ||
    error === null ||
    (error as { code?: number }).code !== 11000
  ) {
    return null;
  }

  const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};

  if (keyValue.routeCode) {
    return new ApiError(409, "Route code already exists.", "ROUTE_CODE_ALREADY_EXISTS", {
      field: "routeCode",
      value: keyValue.routeCode,
    });
  }

  if (keyValue.routeName) {
    return new ApiError(409, "Route name already exists.", "ROUTE_NAME_ALREADY_EXISTS", {
      field: "routeName",
      value: keyValue.routeName,
    });
  }

  return new ApiError(409, "Duplicate route value already exists.", "DUPLICATE_ROUTE_VALUE", keyValue);
};

export const buildRouteFilter = (query: ListRoutesQuery): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};

  if (query.search) {
    const pattern = new RegExp(escapeRegExp(query.search), "i");

    filter.$or = [
      { routeName: pattern },
      { routeCode: pattern },
      { pickupLocations: pattern },
      { dropLocation: pattern },
    ];
  }

  if (query.status) {
    filter.isActive = query.status === "active";
  }

  return filter;
};

export const listRoutes = async (query: ListRoutesQuery) => {
  const filter = buildRouteFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    TransportRoute.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    TransportRoute.countDocuments(filter),
  ]);

  return {
    items: items.map((route) => route.toTransportRoute()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
};

export const getRouteById = async (id: string) => {
  const route = await TransportRoute.findById(id);

  if (!route) {
    throw new ApiError(404, "Route not found.", "ROUTE_NOT_FOUND");
  }

  return route.toTransportRoute();
};

export const createRoute = async (input: CreateRouteInput) => {
  try {
    const route = await TransportRoute.create({
      routeName: input.routeName.trim(),
      routeCode: input.routeCode.trim(),
      pickupLocations: input.pickupLocations.map((location) => location.trim()),
      dropLocation: input.dropLocation.trim(),
      isActive: input.isActive,
    });

    return route.toTransportRoute();
  } catch (error) {
    const mappedError = mapDuplicateRouteError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateRoute = async (id: string, input: UpdateRouteInput) => {
  const route = await TransportRoute.findById(id);

  if (!route) {
    throw new ApiError(404, "Route not found.", "ROUTE_NOT_FOUND");
  }

  if (input.routeName !== undefined) route.routeName = input.routeName.trim();
  if (input.routeCode !== undefined) route.routeCode = input.routeCode.trim();
  if (input.pickupLocations !== undefined) {
    route.pickupLocations = input.pickupLocations.map((location) => location.trim());
  }
  if (input.dropLocation !== undefined) route.dropLocation = input.dropLocation.trim();
  if (input.isActive !== undefined) route.isActive = input.isActive;

  try {
    await route.save();
    return route.toTransportRoute();
  } catch (error) {
    const mappedError = mapDuplicateRouteError(error);
    if (mappedError) throw mappedError;
    throw error;
  }
};

export const updateRouteStatus = async (id: string, isActive: boolean) => {
  const route = await TransportRoute.findById(id);

  if (!route) {
    throw new ApiError(404, "Route not found.", "ROUTE_NOT_FOUND");
  }

  route.isActive = isActive;
  await route.save();

  return route.toTransportRoute();
};

// Delete route
export const deleteRoute = async (id: string) => {
  const deletedRoute = await TransportRoute.findByIdAndDelete(id);

  if (!deletedRoute) {
    throw new ApiError(404, "Route not found.", "ROUTE_NOT_FOUND");
  }

  return deletedRoute;
};