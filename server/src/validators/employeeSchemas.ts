import { z } from "zod";

export const listTaskManagerEmployeesQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListTaskManagerEmployeesQuery = z.infer<typeof listTaskManagerEmployeesQuerySchema>;
