import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as driverController from "../controllers/driverController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createDriverSchema,
  listDriversQuerySchema,
  updateDriverSchema,
  updateDriverStatusSchema,
} from "../validators/driverSchemas";

export const driverRoutes = Router();

driverRoutes.use(requireAuth);

driverRoutes.get(
  "/summary",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  driverController.driverSummary,
);

driverRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  validate({ query: listDriversQuerySchema }),
  driverController.listDrivers,
);

driverRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.CREATE_DRIVER),
  validate({ body: createDriverSchema }),
  driverController.createDriver,
);

driverRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  validate({ params: objectIdSchema }),
  driverController.getDriver,
);

driverRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.EDIT_DRIVER),
  validate({ params: objectIdSchema, body: updateDriverSchema }),
  driverController.updateDriver,
);

driverRoutes.patch(
  "/:id/status",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.EDIT_DRIVER),
  validate({ params: objectIdSchema, body: updateDriverStatusSchema }),
  driverController.updateDriverStatus,
);

driverRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema }),
  driverController.deleteDriver,
);
