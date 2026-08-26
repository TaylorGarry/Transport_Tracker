import { z } from "zod";

const timeSchema = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Valid time is required.");

export const createShiftSchema = z.object({
  shiftName: z.string().trim().min(1, "Shift name is required."),
  shiftCode: z.string().trim().min(1, "Shift code is required."),
  startTime: timeSchema,
  endTime: timeSchema,
  isOvernight: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateShiftSchema = z.object({
  shiftName: z.string().trim().min(1, "Shift name cannot be empty.").optional(),
  shiftCode: z.string().trim().min(1, "Shift code cannot be empty.").optional(),
  startTime: timeSchema.optional(),
  endTime: timeSchema.optional(),
  isOvernight: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const updateShiftStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listShiftsQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateShiftInput = z.infer<typeof createShiftSchema>;
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;
export type ListShiftsQuery = z.infer<typeof listShiftsQuerySchema>;
