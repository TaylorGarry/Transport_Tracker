import { Router } from "express";
import * as authController from "../controllers/authController";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  deviceLoginCompleteSchema,
  resetPasswordSchema,
} from "../validators/authSchemas";

export const authRoutes = Router();

authRoutes.post("/login", validate({ body: loginSchema }), authController.login);
authRoutes.post("/device-login/complete", validate({ body: deviceLoginCompleteSchema }), authController.completeDeviceLogin);
authRoutes.post("/logout", requireAuth, authController.logout);
authRoutes.get("/me", requireAuth, authController.me);
authRoutes.post(
  "/change-password",
  requireAuth,
  validate({ body: changePasswordSchema }),
  authController.changePassword,
);
authRoutes.post("/forgot-password", validate({ body: forgotPasswordSchema }), authController.forgotPassword);
authRoutes.post("/reset-password", validate({ body: resetPasswordSchema }), authController.resetPassword);
