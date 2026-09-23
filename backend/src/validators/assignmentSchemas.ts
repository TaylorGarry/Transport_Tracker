import { z } from "zod";

export const createAssignmentSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee is required."),
  routeId: z.string().trim().min(1, "Route is required."),
  cabId: z.string().trim().min(1, "Cab is required."),
  isActive: z.boolean().default(true),
});

export const updateAssignmentSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee cannot be empty.").optional(),
  routeId: z.string().trim().min(1, "Route cannot be empty.").optional(),
  cabId: z.string().trim().min(1, "Cab cannot be empty.").optional(),
  isActive: z.boolean().optional(),
});

export const listAssignmentsQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>;
export type ListAssignmentsQuery = z.infer<typeof listAssignmentsQuerySchema>;
