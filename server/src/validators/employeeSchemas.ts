import { z } from "zod";

export const listTaskManagerEmployeesQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const updateTaskManagerEmployeeTransportFieldsSchema = z.object({
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
  transportOffice: z.enum(["Yes", "No"], { error: "Select Yes or No for Transport Office." }),
}).strict();

export type ListTaskManagerEmployeesQuery = z.infer<typeof listTaskManagerEmployeesQuerySchema>;
export type UpdateTaskManagerEmployeeTransportFieldsInput = z.infer<typeof updateTaskManagerEmployeeTransportFieldsSchema>;
