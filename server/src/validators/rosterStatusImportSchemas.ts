import { z } from "zod";

const rosterStatusImportRowSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee ID is required."),
  rosterDate: z.coerce.date(),
  rosterStatus: z.string().trim().min(1, "Roster status is required."),
});

export const rosterStatusImportSchema = z.object({
  rows: z.array(rosterStatusImportRowSchema).min(1, "At least one roster status row is required."),
  sourceFileName: z.string().trim().optional().or(z.literal("")),
});

export type RosterStatusImportInput = z.infer<typeof rosterStatusImportSchema>;
