import { z } from "zod";

const importRowSchema = z.object({
  employeeId: z.string().trim().optional().or(z.literal("")),
  pseudoName: z.string().trim().optional().or(z.literal("")),
  driverEmail: z.string().trim().optional().or(z.literal("")),
  driverName: z.string().trim().optional().or(z.literal("")),
  routeCode: z.string().trim().optional().or(z.literal("")),
  routeName: z.string().trim().optional().or(z.literal("")),
  cabNumber: z.string().trim().min(1, "Cab number is required."),
  shiftCode: z.string().trim().min(1, "Shift code is required."),
  rosterDate: z.coerce.date(),
  shiftStartDateTime: z.coerce.date(),
  shiftEndDateTime: z.coerce.date(),
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
  pickupDateTime: z.coerce.date(),
  dropLocation: z.string().trim().min(1, "Drop location is required."),
  dropDateTime: z.coerce.date(),
  rosterStatus: z.string().trim().min(1, "Roster status is required."),
  transportInstructions: z.string().trim().optional().or(z.literal("")),
});

export const rosterImportPreviewSchema = z.object({
  weekStartDate: z.coerce.date(),
  weekEndDate: z.coerce.date(),
  rows: z.array(importRowSchema).min(1, "At least one roster row is required."),
});

export const rosterImportConfirmSchema = rosterImportPreviewSchema;

export type RosterImportPreviewInput = z.infer<typeof rosterImportPreviewSchema>;
export type RosterImportConfirmInput = z.infer<typeof rosterImportConfirmSchema>;
