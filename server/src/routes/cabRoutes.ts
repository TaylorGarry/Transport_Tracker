import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as cabController from "../controllers/cabController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createCabSchema,
  listCabsQuerySchema,
  updateCabSchema,
  updateCabStatusSchema,
} from "../validators/cabSchemas";

export const cabRoutes = Router();

cabRoutes.use(requireAuth);

cabRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_CABS),
  validate({ query: listCabsQuerySchema }),
  cabController.listCabs,
);

cabRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_CABS),
  validate({ body: createCabSchema }),
  cabController.createCab,
);

cabRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_CABS),
  validate({ params: objectIdSchema }),
  cabController.getCab,
);

cabRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_CABS),
  validate({ params: objectIdSchema, body: updateCabSchema }),
  cabController.updateCab,
);

cabRoutes.patch(
  "/:id/status",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_CABS),
  validate({ params: objectIdSchema, body: updateCabStatusSchema }),
  cabController.updateCabStatus,
);

// Delete cab
cabRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_CABS),
  validate({ params: objectIdSchema }),
  cabController.deleteCab,
);