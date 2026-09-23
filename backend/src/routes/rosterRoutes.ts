import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as rosterImportController from "../controllers/rosterImportController";
import * as rosterStatusImportController from "../controllers/rosterStatusImportController";
import * as rosterController from "../controllers/rosterController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createRosterSchema,
  listRostersQuerySchema,
  updateRosterSchema,
} from "../validators/rosterSchemas";
import { rosterImportConfirmSchema, rosterImportPreviewSchema } from "../validators/rosterImportSchemas";
import { rosterStatusImportSchema } from "../validators/rosterStatusImportSchemas";

export const rosterRoutes = Router();

rosterRoutes.use(requireAuth);

rosterRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ query: listRostersQuerySchema }),
  rosterController.listRosters,
);

rosterRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ body: createRosterSchema }),
  rosterController.createRoster,
);

rosterRoutes.post(
  "/import/preview",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ body: rosterImportPreviewSchema }),
  rosterImportController.preview,
);

rosterRoutes.post(
  "/import/confirm",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ body: rosterImportConfirmSchema }),
  rosterImportController.confirm,
);

rosterRoutes.post(
  "/:id/status-import",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema, body: rosterStatusImportSchema }),
  rosterStatusImportController.importStatuses,
);

rosterRoutes.get(
  "/driver",
  requireRole(ROLES.DRIVER),
  rosterController.driverDashboard,
);

rosterRoutes.get(
  "/my",
  requireRole(ROLES.EMPLOYEE),
  rosterController.employeeDashboard,
);

rosterRoutes.get(
  "/summary",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  rosterController.managerSummary,
);

rosterRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema }),
  rosterController.getRoster,
);

rosterRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema, body: updateRosterSchema }),
  rosterController.updateRoster,
);

rosterRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema }),
  rosterController.deleteRoster,
);

rosterRoutes.post(
  "/:id/publish",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema }),
  rosterController.publishRoster,
);
