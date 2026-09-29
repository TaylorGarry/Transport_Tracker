import { z } from "zod";

const pickupLocationSchema = z.string().trim().min(1, "Pickup location is required.");

export const createRouteSchema = z.object({
  routeName: z.string().trim().min(1, "Route name is required."),
  routeCode: z.string().trim().min(1, "Route code is required."),
  pickupLocations: z.array(pickupLocationSchema).default([]),
  dropLocation: z.string().trim().min(1, "Drop location is required."),
  isActive: z.boolean().default(true),
});

export const updateRouteSchema = z.object({
  routeName: z.string().trim().min(1, "Route name cannot be empty.").optional(),
  routeCode: z.string().trim().min(1, "Route code cannot be empty.").optional(),
  pickupLocations: z.array(pickupLocationSchema).optional(),
  dropLocation: z.string().trim().min(1, "Drop location cannot be empty.").optional(),
  isActive: z.boolean().optional(),
});

export const updateRouteStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listRoutesQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateRouteInput = z.infer<typeof createRouteSchema>;
export type UpdateRouteInput = z.infer<typeof updateRouteSchema>;
export type ListRoutesQuery = z.infer<typeof listRoutesQuerySchema>;
