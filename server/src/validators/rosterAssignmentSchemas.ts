import { z } from "zod";

export const rosterAssignmentStatusSchema = z.enum(["ASSIGNED", "CANCELLED"]);
export const rosterDailyStatusSchema = z.enum([
  "P",
  "WO",
  "L",
  "NCNS",
  "UL",
  "LWP",
  "BL",
  "H",
  "LWD",
  "HD",
  "OT",
  "FWO",
  "EXIT",
  "SELF",
  "DID_NOT_BOARD",
  "CAB_MOVED",
  "NO_CHANGE",
]);

export const createRosterAssignmentSchema = z.object({
  rosterId: z.string().trim().min(1, "Roster is required."),
  rosterDate: z.coerce.date(),
  employeeId: z.string().trim().min(1, "Employee is required."),
  driverId: z.string().trim().min(1, "Driver is required."),
  cabId: z.string().trim().min(1, "Cab is required."),
  routeId: z.string().trim().min(1, "Route is required."),
  shiftId: z.string().trim().min(1, "Shift is required."),
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
  shiftStartDateTime: z.coerce.date().optional(),
  shiftEndDateTime: z.coerce.date().optional(),
  pickupDateTime: z.coerce.date(),
  dropLocation: z.string().trim().min(1, "Drop location is required."),
  dropDateTime: z.coerce.date(),
  startDropDateTime: z.coerce.date().optional(),
  endDropDateTime: z.coerce.date().optional(),
  rosterStatus: rosterDailyStatusSchema.default("P"),
  originalRosterStatus: z.string().trim().optional().or(z.literal("")),
  transportInstructions: z.string().trim().optional().or(z.literal("")),
  status: rosterAssignmentStatusSchema.default("ASSIGNED"),
});

const bulkEmployeeAssignmentSchema = z.object({
  employeeId: z.string().trim().min(1, "Employee is required."),
  pickupLocation: z.string().trim().min(1, "Pickup location is required."),
  pickupTime: z.string().trim().min(1, "Pickup time is required."),
  startDropTime: z.string().trim().min(1, "Start drop time is required."),
  endDropTime: z.string().trim().min(1, "End drop time is required."),
});

export const bulkRosterAssignmentSchema = createRosterAssignmentSchema
  .omit({ employeeId: true, pickupLocation: true, rosterDate: true })
  .extend({
    rosterDate: z.coerce.date().optional(),
    rosterDates: z.array(z.coerce.date()).optional(),
    pickupLocation: z.string().trim().min(1, "Pickup location is required.").optional(),
    employeeIds: z.array(z.string().trim().min(1, "Employee is required.")).optional(),
    employeeAssignments: z.array(bulkEmployeeAssignmentSchema).optional(),
  })
  .superRefine((value, context) => {
    const hasEmployeeIds = Boolean(value.employeeIds?.length);
    const hasEmployeeAssignments = Boolean(value.employeeAssignments?.length);
    const hasRosterDate = Boolean(value.rosterDate);
    const hasRosterDates = Boolean(value.rosterDates?.length);

    if (!hasRosterDate && !hasRosterDates) {
      context.addIssue({
        code: "custom",
        path: ["rosterDates"],
        message: "Select at least one roster date.",
      });
    }

    if (!hasEmployeeIds && !hasEmployeeAssignments) {
      context.addIssue({
        code: "custom",
        path: ["employeeAssignments"],
        message: "Select at least one employee.",
      });
    }

    if (hasEmployeeIds && hasEmployeeAssignments) {
      context.addIssue({
        code: "custom",
        path: ["employeeAssignments"],
        message: "Use either employeeIds or employeeAssignments, not both.",
      });
    }

    if (hasEmployeeIds && !value.pickupLocation) {
      context.addIssue({
        code: "custom",
        path: ["pickupLocation"],
        message: "Pickup location is required.",
      });
    }
  });

export const updateRosterAssignmentSchema = z.object({
  rosterDate: z.coerce.date().optional(),
  employeeId: z.string().trim().min(1).optional(),
  driverId: z.string().trim().min(1).optional(),
  cabId: z.string().trim().min(1).optional(),
  routeId: z.string().trim().min(1).optional(),
  shiftId: z.string().trim().min(1).optional(),
  pickupLocation: z.string().trim().min(1).optional(),
  shiftStartDateTime: z.coerce.date().optional(),
  shiftEndDateTime: z.coerce.date().optional(),
  pickupDateTime: z.coerce.date().optional(),
  dropLocation: z.string().trim().min(1).optional(),
  dropDateTime: z.coerce.date().optional(),
  startDropDateTime: z.coerce.date().optional(),
  endDropDateTime: z.coerce.date().optional(),
  rosterStatus: rosterDailyStatusSchema.optional(),
  originalRosterStatus: z.string().trim().optional().or(z.literal("")),
  transportInstructions: z.string().trim().optional().or(z.literal("")),
  status: rosterAssignmentStatusSchema.optional(),
});

export const listRosterAssignmentsQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  rosterId: z.string().trim().optional().or(z.literal("")),
  driverId: z.string().trim().optional().or(z.literal("")),
  cabId: z.string().trim().optional().or(z.literal("")),
  routeId: z.string().trim().optional().or(z.literal("")),
  shiftId: z.string().trim().optional().or(z.literal("")),
  status: rosterAssignmentStatusSchema.optional(),
  rosterDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateRosterAssignmentInput = z.infer<typeof createRosterAssignmentSchema>;
export type BulkRosterAssignmentInput = z.infer<typeof bulkRosterAssignmentSchema>;
export type UpdateRosterAssignmentInput = z.infer<typeof updateRosterAssignmentSchema>;
export type ListRosterAssignmentsQuery = z.infer<typeof listRosterAssignmentsQuerySchema>;
