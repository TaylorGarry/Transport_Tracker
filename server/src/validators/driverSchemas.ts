import { z } from "zod";
import { passwordSchema } from "./common";

export const createDriverSchema = z
  .object({
    vehicleNumber: z.string().trim().min(1, "Vehicle number is required."),
    name: z.string().trim().min(2, "Name is required.").max(120),
    email: z.string().trim().email("Valid email is required."),
    phone: z.string().trim().optional().or(z.literal("")),
    password: passwordSchema,
    confirmPassword: z.string(),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const updateDriverSchema = z.object({
  vehicleNumber: z.string().trim().min(1, "Vehicle number cannot be empty.").optional().or(z.literal("")),
  name: z.string().trim().min(2, "Name is required.").max(120).optional(),
  email: z.string().trim().email("Valid email is required.").optional(),
  phone: z.string().trim().optional().or(z.literal("")),
  password: passwordSchema.optional(),
  confirmPassword: z.string().optional(),
  isActive: z.boolean().optional(),
}).refine((data) => {
  if (data.password === undefined && data.confirmPassword === undefined) {
    return true;
  }
  return data.password === data.confirmPassword;
}, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const updateDriverStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listDriversQuerySchema = z.object({
  search: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateDriverInput = z.infer<typeof createDriverSchema>;
export type UpdateDriverInput = z.infer<typeof updateDriverSchema>;
export type ListDriversQuery = z.infer<typeof listDriversQuerySchema>;
