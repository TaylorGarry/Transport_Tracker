import type { NextFunction, Request, Response } from "express";
import crypto from "crypto";
import {
  isLegacyAdminRole,
  normalizeLegacyRole,
  PERMISSIONS,
  ROLES,
  type Permission,
  type Role,
} from "../constants/access";
import { User } from "../models/User";
import { RegisteredDevice } from "../models/RegisteredDevice";
import { DeviceRequestNonce } from "../models/DeviceRequestNonce";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import { ApiError } from "../utils/apiError";
import { verifyAccessToken } from "../utils/token";
import "../types/express";

const verifyRequestProof = (req: Request, token: string, publicKey: string): string | null => {
  try {
    const timestamp = req.header("x-device-timestamp") ?? "";
    const signature = req.header("x-device-signature") ?? "";
    const nonce = req.header("x-device-nonce") ?? "";
    const time = Number(timestamp);
    if (!Number.isFinite(time) || Math.abs(Date.now() - time) > 60_000 || !/^[0-9a-f-]{36}$/i.test(nonce)) return null;
    const raw = Buffer.from(signature, "base64url");
    if (raw.length !== 64) return null;
    const toDerInt = (part: Buffer) => { let i = 0; while (i < part.length - 1 && part[i] === 0) i++; let n = part.subarray(i); if (n[0] & 0x80) n = Buffer.concat([Buffer.from([0]), n]); return Buffer.concat([Buffer.from([2, n.length]), n]); };
    const content = Buffer.concat([toDerInt(raw.subarray(0, 32)), toDerInt(raw.subarray(32))]);
    const der = Buffer.concat([Buffer.from([0x30, content.length]), content]);
    const message = `${req.method.toUpperCase()}\n${req.originalUrl}\n${timestamp}\n${nonce}\n${token}`;
    return crypto.verify("sha256", Buffer.from(message), { key: publicKey, format: "pem", type: "spki" }, der) ? nonce : null;
  } catch { return null; }
};

const enforceRequestProof = async (req: Request, token: string, payload: ReturnType<typeof verifyAccessToken>) => {
  const accountSource = payload.source === "taskManager" ? "taskmanager" : "transport";
  if (!payload.deviceId || !payload.deviceVersion) throw new ApiError(401, "This session is not bound to a verified device. Please sign in again.", "DEVICE_SESSION_REQUIRED");
  const device = await RegisteredDevice.findOne({ accountId: payload.userId, accountSource, deviceId: payload.deviceId, status: "active", registrationVersion: payload.deviceVersion }).select("publicKey").lean();
  if (!device) throw new ApiError(401, "This device session has been revoked or replaced. Please sign in again.", "DEVICE_SESSION_REVOKED");
  if (req.header("x-device-id") !== payload.deviceId) throw new ApiError(401, "Device verification failed. Sign in again using your registered browser.", "DEVICE_PROOF_INVALID");
  const nonce = verifyRequestProof(req, token, device.publicKey);
  if (!nonce) throw new ApiError(401, "Device verification failed. Sign in again using your registered browser.", "DEVICE_PROOF_INVALID");
  try { await DeviceRequestNonce.create({ nonce, expiresAt: new Date(Date.now() + 2 * 60_000) }); }
  catch (error) { if ((error as { code?: number }).code === 11000) throw new ApiError(401, "This signed request was already used.", "DEVICE_PROOF_REPLAYED"); throw error; }
};

const getBearerToken = (authorization?: string): string | null => {
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }
  return authorization.slice("Bearer ".length);
};

export const requireAuth = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = getBearerToken(req.headers.authorization);
    if (!token) {
      throw new ApiError(401, "Authentication is required.", "UNAUTHORIZED");
    }

    const payload = verifyAccessToken(token);
    if (payload.source === "taskManager") {
      const taskManagerUser = await getTaskManagerUserModel().findById(payload.userId).select("-password -faceAttendance -accountDetails").lean();
      if (!taskManagerUser) {
        throw new ApiError(401, "Authenticated user no longer exists.", "UNAUTHORIZED");
      }
      if (
        String(taskManagerUser.accountType).toLowerCase() !== "employee" ||
        payload.role !== ROLES.EMPLOYEE
      ) {
        throw new ApiError(401, "TaskManager authentication is only available to employees.", "UNAUTHORIZED");
      }
      if (taskManagerUser.isActive === false || taskManagerUser.active === false) {
        throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
      }
      await enforceRequestProof(req, token, payload);
      req.user = {
        id: String(taskManagerUser._id),
        employeeId: typeof taskManagerUser.empId === "string" ? taskManagerUser.empId : undefined,
        name: taskManagerUser.realName || taskManagerUser.username || taskManagerUser.pseudoName || "TaskManager user",
        email: taskManagerUser.personalEmailId || taskManagerUser.username || "",
        phone: taskManagerUser.contactNumber,
        role: payload.role,
        permissions: [],
        isActive: true,
        createdAt: taskManagerUser.createdAt,
        updatedAt: taskManagerUser.updatedAt,
        source: "taskManager",
      };
      next();
      return;
    }
    const user = await User.findById(payload.userId);
    if (!user) {
      throw new ApiError(401, "Authenticated user no longer exists.", "UNAUTHORIZED");
    }
    if (!user.isActive) {
      throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
    }
    const role = normalizeLegacyRole(user.role);
    if (role === ROLES.EMPLOYEE) {
      throw new ApiError(401, "Employee accounts must sign in through TaskManager.", "TASK_MANAGER_LOGIN_REQUIRED");
    }
    if (!role) {
      throw new ApiError(401, "This account role is not supported.", "UNAUTHORIZED");
    }
    if (role !== ROLES.SUPER_ADMIN && role !== ROLES.TRANSPORT_MANAGER) await enforceRequestProof(req, token, payload);
    const permissions = isLegacyAdminRole(user.role)
      ? Object.values(PERMISSIONS)
      : role === ROLES.TRANSPORT_MANAGER
        ? user.permissions
        : [];
    req.user = { ...user.toAuthUser(), role, permissions, source: "legacy" };
    next();
  } catch (error) {
    next(error);
  }
};

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, "Authentication is required.", "UNAUTHORIZED"));
      return;
    }
    if (req.user.role === ROLES.SUPER_ADMIN || roles.includes(req.user.role)) {
      next();
      return;
    }
    next(new ApiError(403, "You do not have permission to perform this action.", "FORBIDDEN"));
  };

export const requirePermission =
  (...permissions: Permission[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, "Authentication is required.", "UNAUTHORIZED"));
      return;
    }
    if (req.user.role === ROLES.SUPER_ADMIN) {
      next();
      return;
    }
    const allowed = permissions.every((permission) => req.user?.permissions.includes(permission));
    if (!allowed) {
      next(new ApiError(403, "You do not have permission to perform this action.", "FORBIDDEN"));
      return;
    }
    next();
  };
