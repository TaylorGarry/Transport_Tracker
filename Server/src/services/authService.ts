import bcrypt from "bcryptjs";
import crypto from "crypto";
import { User } from "../models/User";
import { ApiError } from "../utils/apiError";
import { signAccessToken } from "../utils/token";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
} from "../validators/authSchemas";

const exposeResetToken = process.env.NODE_ENV !== "production";

export const login = async (input: LoginInput) => {
  const identifier = input.identifier.trim();
  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { employeeId: identifier }],
  }).select("+passwordHash");

  if (!user || !(await user.comparePassword(input.password))) {
    throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
  }
  if (!user.isActive) {
    throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
  }

  user.lastLoginAt = new Date();
  await user.save();

  return {
    token: signAccessToken({ userId: user._id.toString(), role: user.role }),
    user: user.toAuthUser(),
  };
};

export const changePassword = async (userId: string, input: ChangePasswordInput): Promise<void> => {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) {
    throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
  }
  if (!(await user.comparePassword(input.currentPassword))) {
    throw new ApiError(400, "Current password is incorrect.", "INVALID_CURRENT_PASSWORD");
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  user.passwordChangedAt = new Date();
  await user.save();
};

export const forgotPassword = async (input: ForgotPasswordInput) => {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select(
    "+resetPasswordTokenHash +resetPasswordExpiresAt",
  );
  if (!user) {
    return {};
  }

  const token = crypto.randomBytes(32).toString("hex");
  user.resetPasswordTokenHash = crypto.createHash("sha256").update(token).digest("hex");
  user.resetPasswordExpiresAt = new Date(Date.now() + 1000 * 60 * 15);
  await user.save();

  return exposeResetToken ? { resetToken: token } : {};
};

export const resetPassword = async (input: ResetPasswordInput): Promise<void> => {
  const tokenHash = crypto.createHash("sha256").update(input.token).digest("hex");
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select("+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt");

  if (!user) {
    throw new ApiError(400, "Reset token is invalid or expired.", "INVALID_RESET_TOKEN");
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  user.passwordChangedAt = new Date();
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();
};
