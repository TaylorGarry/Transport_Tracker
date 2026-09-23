import { z } from "zod";

export const rosterStatusSchema = z.enum(["DRAFT", "PUBLISHED"]);

export const createRosterSchema = z.object({
  weekStartDate: z.coerce.date(),
  weekEndDate: z.coerce.date(),
});

export const updateRosterSchema = z.object({
  weekStartDate: z.coerce.date().optional(),
  weekEndDate: z.coerce.date().optional(),
  status: rosterStatusSchema.optional(),
});

export const publishRosterSchema = z.object({});

export const listRostersQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: rosterStatusSchema.optional(),
  rosterDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateRosterInput = z.infer<typeof createRosterSchema>;
export type UpdateRosterInput = z.infer<typeof updateRosterSchema>;
export type ListRostersQuery = z.infer<typeof listRostersQuerySchema>;
