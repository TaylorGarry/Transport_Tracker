import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as assignmentController from "../controllers/assignmentController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createAssignmentSchema,
  listAssignmentsQuerySchema,
  updateAssignmentSchema,
} from "../validators/assignmentSchemas";

export const assignmentRoutes = Router();

assignmentRoutes.use(requireAuth);

assignmentRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ASSIGNMENTS),
  validate({ query: listAssignmentsQuerySchema }),
  assignmentController.listAssignments,
);

assignmentRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ASSIGNMENTS),
  validate({ body: createAssignmentSchema }),
  assignmentController.createAssignment,
);

assignmentRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ASSIGNMENTS),
  validate({ params: objectIdSchema }),
  assignmentController.getAssignment,
);

assignmentRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ASSIGNMENTS),
  validate({ params: objectIdSchema, body: updateAssignmentSchema }),
  assignmentController.updateAssignment,
);

assignmentRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ASSIGNMENTS),
  validate({ params: objectIdSchema }),
  assignmentController.deleteAssignment,
);
