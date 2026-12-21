import type { Request, Response } from "express";
import * as authService from "../services/authService";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
} from "../validators/authSchemas";

export const login = asyncHandler(async (req: Request<object, object, LoginInput>, res: Response) => {
  const data = await authService.beginLogin(req.body);
  res.json({ success: true, data });
});

export const completeDeviceLogin = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.completeDeviceLogin(req.body);
  res.json({ success: true, data });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, message: "Logged out successfully." });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  res.json({ success: true, data: { user: req.user } });
});

export const changePassword = asyncHandler(
  async (req: Request<object, object, ChangePasswordInput>, res: Response) => {
    await authService.changePassword(req.user?.id ?? "", req.body, req.user?.source ?? "legacy");
    res.json({ success: true, message: "Password changed successfully." });
  },
);

export const forgotPassword = asyncHandler(
  async (req: Request<object, object, ForgotPasswordInput>, res: Response) => {
    const data = await authService.forgotPassword(req.body);
    res.json({
      success: true,
      message: "If the email exists, password reset instructions will be available.",
      data,
    });
  },
);

export const resetPassword = asyncHandler(
  async (req: Request<object, object, ResetPasswordInput>, res: Response) => {
    await authService.resetPassword(req.body);
    res.json({ success: true, message: "Password reset successfully." });
  },
);
