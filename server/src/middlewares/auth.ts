import type { NextFunction, Request, Response } from "express";
import {
  isLegacyAdminRole,
  normalizeLegacyRole,
  PERMISSIONS,
  ROLES,
  type Permission,
  type Role,
} from "../constants/access";
import { User } from "../models/User";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import { ApiError } from "../utils/apiError";
import { verifyAccessToken } from "../utils/token";
import "../types/express";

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
