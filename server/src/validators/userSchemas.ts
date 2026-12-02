import { z } from "zod";
import { permissionSchema, passwordSchema } from "./common";

const manageableRoleSchema = z.enum(["SUPER_ADMIN", "TRANSPORT_MANAGER"]);

export const createUserSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().email(),
    phone: z.string().trim().optional().or(z.literal("")),
    password: passwordSchema,
    confirmPassword: z.string(),
    role: manageableRoleSchema,
    permissions: z.array(permissionSchema).default([]),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
  
export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().optional().or(z.literal("")),
  role: manageableRoleSchema.optional(),
  permissions: z.array(permissionSchema).optional(),
  password: passwordSchema.optional(),
  isActive: z.boolean().optional(),
});

export const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

export const updatePermissionsSchema = z.object({
  permissions: z.array(permissionSchema),
});

export const listUsersQuerySchema = z.object({
  search: z.string().optional(),
  role: manageableRoleSchema.optional(),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
