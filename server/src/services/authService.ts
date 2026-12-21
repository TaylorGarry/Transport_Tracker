import bcrypt from "bcryptjs";
import crypto from "crypto";
import { RegisteredDevice } from "../models/RegisteredDevice";
import { DeviceRegistrationHistory } from "../models/DeviceRegistrationHistory";
import { DeviceAuthChallenge } from "../models/DeviceAuthChallenge";
import { env } from "../config/env";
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
import { hashReplacementCode, legacyReplacementCodeHash } from "../utils/deviceReplacementCode";

const exposeResetToken = process.env.NODE_ENV !== "production";

const authenticateCredentials = async (input: LoginInput) => {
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
    return { accountId: user.id, accountSource: "taskmanager" as const, role, user };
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

  const permissions = isLegacyAdminRole(user.role)
    ? Object.values(PERMISSIONS)
    : role === ROLES.TRANSPORT_MANAGER
      ? user.permissions
      : [];

  return { accountId: user._id.toString(), accountSource: "transport" as const, role, user: { ...user.toAuthUser(), role, permissions, source: "legacy" as const } };
};

const hash = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

export const beginLogin = async (input: LoginInput & { deviceId?: string; publicKey?: string; device?: Record<string, string> }) => {
  const identity = await authenticateCredentials(input);
  if (identity.role === ROLES.SUPER_ADMIN || identity.role === ROLES.TRANSPORT_MANAGER) {
    if (identity.accountSource === "transport") await User.findByIdAndUpdate(identity.accountId, { $set: { lastLoginAt: new Date() } });
    return { token: signAccessToken({ userId: identity.accountId, role: identity.role, source: "legacy" }), user: identity.user };
  }
  if (!input.deviceId) throw new ApiError(400, "This browser cannot securely register a device. Use a supported browser with Web Crypto and IndexedDB.", "DEVICE_CLIENT_REQUIRED");
  const device = await RegisteredDevice.findOne({ accountId: identity.accountId, accountSource: identity.accountSource, status: "active" }).lean();
  if (device && device.deviceId !== input.deviceId) {
    throw new ApiError(403, "Your ID and password are correct, but this account is registered on another device. Please log in using the same device you used during your first login. If you have changed your device, contact your Admin or Transport Manager.", "DEVICE_NOT_AUTHORIZED");
  }
  let replacementAuthorizationId: unknown;
  if (!device) {
    const hasHistory = await DeviceRegistrationHistory.exists({ accountId: identity.accountId, accountSource: identity.accountSource });
    if (hasHistory) {
      const replacement = await DeviceRegistrationHistory.findOne({ accountId: identity.accountId, accountSource: identity.accountSource, action: "replacement_approved", authorizationExpiresAt: { $gt: new Date() }, consumedAt: { $exists: false }, authorizationLockedAt: { $exists: false } }).sort({ createdAt: -1 });
      if (!replacement) throw new ApiError(403, "This account needs an Admin or Transport Manager to authorize a replacement device.", "DEVICE_REPLACEMENT_REQUIRED");
      const replacementHash = input.replacementCode ? hashReplacementCode(input.replacementCode, identity.accountSource, identity.accountId, env.jwtSecret) : "";
      const legacyHash = input.replacementCode && input.replacementCode.length !== 6 ? legacyReplacementCodeHash(input.replacementCode) : "";
      if (replacement.authorizationHash !== replacementHash && replacement.authorizationHash !== legacyHash) {
        const updated = await DeviceRegistrationHistory.findOneAndUpdate({ _id: replacement._id, authorizationLockedAt: { $exists: false }, $or: [{ authorizationAttempts: { $lt: 5 } }, { authorizationAttempts: { $exists: false } }] }, { $inc: { authorizationAttempts: 1 } }, { new: true });
        if (updated && updated.authorizationAttempts >= 5) {
          updated.authorizationLockedAt = new Date();
          updated.consumedAt = new Date();
          await updated.save();
        }
        throw new ApiError(403, "The device replacement code is incorrect or expired. Check the code or ask an Admin or Transport Manager to authorize another replacement.", "DEVICE_REPLACEMENT_CODE_INVALID");
      }
      replacementAuthorizationId = replacement._id;
    }
    if (!input.publicKey || input.publicKey.length > 2048) throw new ApiError(400, "A browser public key is required to register this device.", "DEVICE_KEY_REQUIRED");
  }
  const challengeId = crypto.randomBytes(32).toString("base64url");
  const nonce = crypto.randomBytes(32).toString("base64url");
  await DeviceAuthChallenge.create({ challengeHash: hash(challengeId), nonce, accountId: identity.accountId, accountSource: identity.accountSource, role: identity.role, user: identity.user, purpose: device ? "login" : "registration", deviceId: input.deviceId, replacementAuthorizationId, expiresAt: new Date(Date.now() + 2 * 60_000) });
  return { challengeId, challenge: nonce, purpose: device ? "login" : "registration", user: identity.user };
};

const verifyEcdsa = (publicKey: string, nonce: string, signature: string): boolean => {
  try {
    const raw = Buffer.from(signature, "base64url");
    if (raw.length !== 64) return false;
    const derInt = (part: Buffer) => { let i = 0; while (i < part.length - 1 && part[i] === 0) i++; let value = part.subarray(i); if (value[0] & 0x80) value = Buffer.concat([Buffer.from([0]), value]); return Buffer.concat([Buffer.from([2, value.length]), value]); };
    const r = derInt(raw.subarray(0, 32)); const s = derInt(raw.subarray(32)); const content = Buffer.concat([r, s]);
    const der = Buffer.concat([Buffer.from([0x30, content.length]), content]);
    return crypto.verify("sha256", Buffer.from(nonce), { key: publicKey, format: "pem", type: "spki" }, der);
  } catch { return false; }
};

export const completeDeviceLogin = async (input: { challengeId: string; signature: string; deviceId: string; publicKey?: string; device?: Record<string, string> }) => {
  const record = await DeviceAuthChallenge.findOneAndUpdate({ challengeHash: hash(input.challengeId), expiresAt: { $gt: new Date() }, consumedAt: { $exists: false } }, { $set: { consumedAt: new Date() } }, { new: true });
  if (!record || record.deviceId !== input.deviceId) throw new ApiError(401, "Device verification challenge is invalid or expired.", "DEVICE_CHALLENGE_INVALID");
  const registered = await RegisteredDevice.findOne({ accountId: record.accountId, accountSource: record.accountSource, status: "active" });
  const publicKey = record.purpose === "registration" ? input.publicKey : registered?.publicKey;
  if (!publicKey || (registered && (registered.deviceId !== input.deviceId || registered.publicKey !== publicKey)) || !verifyEcdsa(publicKey, record.nonce, input.signature)) throw new ApiError(403, "Device cryptographic verification failed.", "DEVICE_PROOF_INVALID");
  let registrationVersion = 1;
  if (record.purpose === "registration") {
    let registrationSource: "self" | "admin" = "self";
    if (record.replacementAuthorizationId) {
      const approval = await DeviceRegistrationHistory.findOneAndUpdate({ _id: record.replacementAuthorizationId, authorizationExpiresAt: { $gt: new Date() }, consumedAt: { $exists: false } }, { $set: { consumedAt: new Date() } }, { new: true });
      if (!approval) throw new ApiError(403, "The device replacement authorization has expired or was already used.", "DEVICE_REPLACEMENT_AUTH_INVALID");
      registrationSource = "admin";
      const prior = await RegisteredDevice.findOne({ accountId: record.accountId, accountSource: record.accountSource }).sort({ registrationVersion: -1 }).lean();
      registrationVersion = (prior?.registrationVersion ?? 0) + 1;
    }
    try {
      await RegisteredDevice.create({ accountId: record.accountId, accountSource: record.accountSource, employeeId: (record.user as { employeeId?: string }).employeeId, deviceId: input.deviceId, publicKey, ...(input.device ?? {}), status: "active", registeredAt: new Date(), lastLoginAt: new Date(), lastVerifiedAt: new Date(), registrationSource, registrationVersion });
      await DeviceRegistrationHistory.create({ accountId: record.accountId, accountSource: record.accountSource, employeeId: (record.user as { employeeId?: string }).employeeId, action: "registered", previousDevice: registrationSource === "admin" ? await RegisteredDevice.findOne({ accountId: record.accountId, accountSource: record.accountSource, status: "replaced" }).lean() : undefined, newDevice: { deviceId: input.deviceId, ...input.device }, reason: registrationSource === "admin" ? "Admin-authorized device replacement completed" : "First login device registration" });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ApiError(409, "A device was registered for this account in another session. Log in from that device.", "DEVICE_ALREADY_REGISTERED");
      throw error;
    }
  } else {
    if (!registered) throw new ApiError(403, "No active registered device was found.", "DEVICE_NOT_AUTHORIZED");
    registered.lastLoginAt = new Date(); registered.lastVerifiedAt = new Date(); await registered.save();
    registrationVersion = registered.registrationVersion;
  }
  if (record.accountSource === "transport") await User.findByIdAndUpdate(record.accountId, { $set: { lastLoginAt: new Date() } });
  const role = record.role as typeof ROLES[keyof typeof ROLES];
  const legacySource = record.accountSource === "taskmanager" ? "taskManager" : "legacy";
  return { token: signAccessToken({ userId: record.accountId, role, source: legacySource, deviceId: input.deviceId, deviceVersion: registrationVersion }), user: record.user };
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
