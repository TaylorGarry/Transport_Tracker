import { z } from "zod";

export const tripTypeSchema = z.enum(["PICKUP", "DROP"]);

export const tripGroupSchema = z.object({
  rosterDate: z.coerce.date(),
  shiftId: z.string().trim().min(1),
  cabId: z.string().trim().min(1),
  routeId: z.string().trim().min(1),
});

export const startTripSchema = tripGroupSchema.extend({
  tripType: tripTypeSchema,
});

export const endTripSchema = startTripSchema;

// Legacy OTP request schemas are paused while QR verification is active.
// export const generateOtpSchema = z.object({
//   assignmentId: z.string().trim().min(1),
//   tripType: tripTypeSchema,
//   otpPurpose: z.enum(["START", "END"]).optional(),
// });

// export const locationSchema = z
//   .object({
//     latitude: z.number().optional(),
//     longitude: z.number().optional(),
//     accuracy: z.number().optional(),
//     locationText: z.string().trim().optional().or(z.literal("")),
//     address: z.string().trim().optional().or(z.literal("")),
//     timestamp: z.coerce.date().optional(),
//   })
//   .optional();

// export const verifyOtpSchema = generateOtpSchema.extend({
//   otp: z.string().trim().regex(/^\d{4,8}$/, "OTP must be numeric."),
//   location: locationSchema,
// });

export const employeeInformedSchema = z.object({
  assignmentId: z.string().trim().min(1),
  reason: z.string().trim().min(1, "Reason is required."),
  comment: z.string().trim().optional().or(z.literal("")),
});

export const officeIpsSchema = z.object({
  ips: z.array(z.string().trim().min(1)).max(4),
});

export const listQuerySchema = z.object({
  rosterDate: z.coerce.date().optional(),
  entity: z.string().trim().optional().or(z.literal("")),
  entityId: z.string().trim().optional().or(z.literal("")),
  rosterId: z.string().trim().optional().or(z.literal("")),
  status: z.string().trim().optional().or(z.literal("")),
  requestType: z.enum(["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"]).optional(),
  requestTypes: z.string().trim().optional().or(z.literal("")),
  history: z.enum(["true", "false"]).optional(),
  search: z.string().trim().max(120).optional().or(z.literal("")),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const createTransportRequestSchema = z.object({
  assignmentId: z.string().trim().min(1),
  requestType: z.enum(["CAB_REASSIGNMENT", "CAB_ARRANGEMENT", "PICKUP_DISCONTINUATION"]),
  reason: z.string().trim().min(1),
  comment: z.string().trim().optional().or(z.literal("")),
});

export const reviewTransportRequestSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "ARRANGED", "CANCELLED"]),
  reviewComment: z.string().trim().optional().or(z.literal("")),
});

export type StartTripInput = z.infer<typeof startTripSchema>;
// export type GenerateOtpInput = z.infer<typeof generateOtpSchema>;
// export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type EmployeeInformedInput = z.infer<typeof employeeInformedSchema>;
export type CreateTransportRequestInput = z.infer<typeof createTransportRequestSchema>;
export type ReviewTransportRequestInput = z.infer<typeof reviewTransportRequestSchema>;
