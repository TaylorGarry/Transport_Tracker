import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as rosterAssignmentController from "../controllers/rosterAssignmentController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  bulkRosterAssignmentSchema,
  createRosterAssignmentSchema,
  listRosterAssignmentsQuerySchema,
  updateRosterAssignmentSchema,
} from "../validators/rosterAssignmentSchemas";

export const rosterAssignmentRoutes = Router();

rosterAssignmentRoutes.use(requireAuth);

rosterAssignmentRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ query: listRosterAssignmentsQuerySchema }),
  rosterAssignmentController.listRosterAssignments,
);

rosterAssignmentRoutes.post(
  "/bulk",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ body: bulkRosterAssignmentSchema }),
  rosterAssignmentController.createBulkRosterAssignments,
);

rosterAssignmentRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ body: createRosterAssignmentSchema }),
  rosterAssignmentController.createRosterAssignment,
);

rosterAssignmentRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema, body: updateRosterAssignmentSchema }),
  rosterAssignmentController.updateRosterAssignment,
);

rosterAssignmentRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema }),
  rosterAssignmentController.deleteRosterAssignment,
);
