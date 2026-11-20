import bcrypt from "bcryptjs";
import crypto from "crypto";
import { User } from "../models/User";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import { ROLES, PERMISSIONS, type Role } from "../constants/access";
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
    accountType: { $in: ["employee", "admin", "superAdmin"] },
    $or: [
      { username: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      { empId: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      { personalEmailId: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    ],
  }).select("+password");

  if (taskManagerUser) {
    const active = taskManagerUser.isActive !== false && taskManagerUser.active !== false;
    if (!active) throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
    if (!(await bcrypt.compare(input.password, String(taskManagerUser.password ?? "")))) {
      throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
    }

    const accountType = String(taskManagerUser.accountType).toLowerCase();
    const role: Role = accountType === "superadmin"
      ? ROLES.SUPER_ADMIN
      : accountType === "admin"
        ? ROLES.TRANSPORT_MANAGER
        : ROLES.EMPLOYEE;
    const user = {
      id: taskManagerUser._id.toString(),
      employeeId: taskManagerUser.empId,
      name: taskManagerUser.realName || taskManagerUser.username || taskManagerUser.pseudoName || "TaskManager user",
      email: taskManagerUser.personalEmailId || taskManagerUser.username || "",
      phone: taskManagerUser.contactNumber,
      role,
      permissions: role === ROLES.TRANSPORT_MANAGER ? Object.values(PERMISSIONS) : [],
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

  // Drivers continue to authenticate against the legacy transport database.
  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { employeeId: identifier }],
  }).select("+passwordHash");

  if (!user || !(await user.comparePassword(input.password))) {
    throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
  }
  if (user.role !== ROLES.DRIVER) {
    throw new ApiError(401, "Invalid login credentials.", "INVALID_CREDENTIALS");
  }
  if (!user.isActive) {
    throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
  }

  user.lastLoginAt = new Date();
  await user.save();

  return {
    token: signAccessToken({ userId: user._id.toString(), role: user.role, source: "legacy" }),
    user: { ...user.toAuthUser(), source: "legacy" as const },
  };
};

export const changePassword = async (userId: string, input: ChangePasswordInput): Promise<void> => {
  const TaskManagerUser = getTaskManagerUserModel();
  const taskManagerUser = await TaskManagerUser.findById(userId).select("+password");
  if (taskManagerUser) {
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
