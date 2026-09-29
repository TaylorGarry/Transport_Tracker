import { z } from "zod";
import { PERMISSION_VALUES, ROLE_VALUES } from "../constants/access";

export const objectIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid MongoDB id."),
});

export const roleSchema = z.enum(ROLE_VALUES);
export const permissionSchema = z.enum(PERMISSION_VALUES);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[A-Z]/, "Password must include an uppercase letter.")
  .regex(/[a-z]/, "Password must include a lowercase letter.")
  .regex(/\d/, "Password must include a number.");
