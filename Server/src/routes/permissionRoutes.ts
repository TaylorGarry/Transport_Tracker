import { Router } from "express";
import { ROLES } from "../constants/access";
import { listPermissions } from "../controllers/userController";
import { requireAuth, requireRole } from "../middlewares/auth";

export const permissionRoutes = Router();

permissionRoutes.get("/", requireAuth, requireRole(ROLES.SUPER_ADMIN), listPermissions);
