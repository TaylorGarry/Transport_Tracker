import bcrypt from "bcryptjs";
import crypto from "crypto";
import { User } from "../models/User";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import {
  isLegacyAdminRole,
  normalizeLegacyRole,
  PERMISSIONS,
  ROLES,
} from "../constants/access";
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
  const TaskManagerUser = getTaskManagerUserModel();
  const taskManagerUser = await TaskManagerUser.findOne({
    accountType: "employee",
    $or: [
      { username: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      { empId: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      { personalEmailId: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    ],
  }).select("+password");

  if (taskManagerUser) {
    if (String(taskManagerUser.accountType).toLowerCase() !== "employee") {
      throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
    }
    const active = taskManagerUser.isActive !== false && taskManagerUser.active !== false;
    if (!active) throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
    if (!(await bcrypt.compare(input.password, String(taskManagerUser.password ?? "")))) {
      throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
    }

    const role = ROLES.EMPLOYEE;
    const user = {
      id: taskManagerUser._id.toString(),
      employeeId: taskManagerUser.empId,
      name: taskManagerUser.realName || taskManagerUser.username || taskManagerUser.pseudoName || "TaskManager user",
      email: taskManagerUser.personalEmailId || taskManagerUser.username || "",
      phone: taskManagerUser.contactNumber,
      role,
      permissions: [],
      isActive: true,
      createdAt: taskManagerUser.createdAt,
      updatedAt: taskManagerUser.updatedAt,
      source: "taskManager" as const,
    };
    return {
      token: signAccessToken({ userId: user.id, role, source: "taskManager" }),
      user,
    };
  }

  // Drivers and transport administrators authenticate against the legacy database.
  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { employeeId: identifier }],
  }).select("+passwordHash");

  if (!user || !(await user.comparePassword(input.password))) {
    throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
  }
  const role = normalizeLegacyRole(user.role);
  if (!role || role === ROLES.EMPLOYEE) {
    throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
  }
  if (!user.isActive) {
    throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const permissions = isLegacyAdminRole(user.role)
    ? Object.values(PERMISSIONS)
    : role === ROLES.TRANSPORT_MANAGER
      ? user.permissions
      : [];

  return {
    token: signAccessToken({ userId: user._id.toString(), role, source: "legacy" }),
    user: { ...user.toAuthUser(), role, permissions, source: "legacy" as const },
  };
};

export const changePassword = async (
  userId: string,
  input: ChangePasswordInput,
  source: "legacy" | "taskManager",
): Promise<void> => {
  if (source === "taskManager") {
    const TaskManagerUser = getTaskManagerUserModel();
    const taskManagerUser = await TaskManagerUser.findOne({
      _id: userId,
      accountType: "employee",
    }).select("+password");
    if (!taskManagerUser) {
      throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
    }
    if (!(await bcrypt.compare(input.currentPassword, String(taskManagerUser.password ?? "")))) {
      throw new ApiError(400, "Current password is incorrect.", "INVALID_CURRENT_PASSWORD");
    }
    taskManagerUser.password = await bcrypt.hash(input.newPassword, 10);
    await taskManagerUser.save();
    return;
  }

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
