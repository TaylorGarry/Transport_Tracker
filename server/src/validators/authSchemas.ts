import { z } from "zod";
import { passwordSchema } from "./common";

export const loginSchema = z.object({
  identifier: z.string().min(1, "Email or employee ID is required."),
  password: z.string().min(1, "Password is required."),
  deviceId: z.string().uuid().optional(),
  replacementCode: z.string().max(200).optional(),
  publicKey: z.string().optional(),
  device: z.object({ deviceName: z.string().max(100).optional(), browser: z.string().max(80).optional(), browserVersion: z.string().max(40).optional(), operatingSystem: z.string().max(80).optional(), deviceType: z.enum(["desktop", "laptop", "tablet", "mobile", "unknown"]).optional() }).optional(),
});

export const deviceLoginCompleteSchema = z.object({ challengeId: z.string().min(32).max(100), signature: z.string().min(80).max(200), deviceId: z.string().uuid(), publicKey: z.string().optional(), device: loginSchema.shape.device });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  newPassword: passwordSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type DeviceLoginCompleteInput = z.infer<typeof deviceLoginCompleteSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
