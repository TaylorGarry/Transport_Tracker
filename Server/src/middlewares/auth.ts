import type { NextFunction, Request, Response } from "express";
import { ROLES, type Permission, type Role } from "../constants/access";
import { User } from "../models/User";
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
    const user = await User.findById(payload.userId);
    if (!user) {
      throw new ApiError(401, "Authenticated user no longer exists.", "UNAUTHORIZED");
    }
    if (!user.isActive) {
      throw new ApiError(403, "This account is inactive.", "ACCOUNT_INACTIVE");
    }

    req.user = user.toAuthUser();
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
