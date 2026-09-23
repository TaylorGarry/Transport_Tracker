import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as shiftController from "../controllers/shiftController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createShiftSchema,
  listShiftsQuerySchema,
  updateShiftSchema,
  updateShiftStatusSchema,
} from "../validators/shiftSchemas";

export const shiftRoutes = Router();

shiftRoutes.use(requireAuth);

shiftRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_SHIFTS),
  validate({ query: listShiftsQuerySchema }),
  shiftController.listShifts,
);

shiftRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_SHIFTS),
  validate({ body: createShiftSchema }),
  shiftController.createShift,
);

shiftRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_SHIFTS),
  validate({ params: objectIdSchema }),
  shiftController.getShift,
);

shiftRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_SHIFTS),
  validate({ params: objectIdSchema, body: updateShiftSchema }),
  shiftController.updateShift,
);

shiftRoutes.patch(
  "/:id/status",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_SHIFTS),
  validate({ params: objectIdSchema, body: updateShiftStatusSchema }),
  shiftController.updateShiftStatus,
);
