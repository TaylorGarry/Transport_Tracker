import { z } from "zod";

export const createEmployeeSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee ID is required."),
  pseudoName: z.string().trim().min(1, "Pseudo name is required."),
  name: z.string().trim().min(2, "Name is required.").max(120),
  email: z.string().trim().email("Valid email is required."),
  phone: z.string().trim().optional().or(z.literal("")),
  department: z.string().trim().optional().or(z.literal("")),
  designation: z.string().trim().optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export const updateEmployeeSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee ID cannot be empty.").optional(),
  pseudoName: z.string().trim().min(1, "Pseudo name cannot be empty.").optional(),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120).optional(),
  email: z.string().trim().email("Valid email is required.").optional(),
  phone: z.string().trim().optional().or(z.literal("")),
  department: z.string().trim().optional().or(z.literal("")),
  designation: z.string().trim().optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const updateEmployeeStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listEmployeesQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
