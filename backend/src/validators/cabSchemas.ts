import { z } from "zod";

export const createCabSchema = z.object({
  cabNumber: z.string().trim().min(1, "Cab number is required."),
  registrationNumber: z.string().trim().min(1, "Registration number is required."),
  capacity: z.coerce.number().int().positive("Capacity must be at least 1."),
  isActive: z.boolean().default(true),
});

export const updateCabSchema = z.object({
  cabNumber: z.string().trim().min(1, "Cab number cannot be empty.").optional(),
  registrationNumber: z.string().trim().min(1, "Registration number cannot be empty.").optional(),
  capacity: z.coerce.number().int().positive("Capacity must be at least 1.").optional(),
  isActive: z.boolean().optional(),
});

export const updateCabStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listCabsQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateCabInput = z.infer<typeof createCabSchema>;
export type UpdateCabInput = z.infer<typeof updateCabSchema>;
export type ListCabsQuery = z.infer<typeof listCabsQuerySchema>;
