
import { Router } from "express";

import {
  getTaskManagerEmployeeController,
  getTaskManagerEmployeeSummaryController,
  listTaskManagerEmployeesController,
  getMyTaskManagerProfileController,
  updateTaskManagerEmployeeTransportFieldsController,
} from "../controllers/employeeController";

import { PERMISSIONS, ROLES } from "../constants/access";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import { updateTaskManagerEmployeeTransportFieldsSchema } from "../validators/employeeSchemas";

import {
  requireAuth,
  requirePermission,
  requireRole,
} from "../middlewares/auth";

export const employeeRoutes = Router();

// Authentication is required for every employee endpoint.
employeeRoutes.use(requireAuth);
employeeRoutes.get("/me", getMyTaskManagerProfileController);

// Restrict employee data access to authorized transport administrators.
employeeRoutes.use(
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_EMPLOYEES)
);

// GET /employees
employeeRoutes.get("/", listTaskManagerEmployeesController);

// GET /employees/summary
employeeRoutes.get("/summary", getTaskManagerEmployeeSummaryController);

// GET /employees/:id
employeeRoutes.get("/:id", getTaskManagerEmployeeController);
employeeRoutes.patch(
  "/:id/transport-fields",
  validate({ params: objectIdSchema, body: updateTaskManagerEmployeeTransportFieldsSchema }),
  updateTaskManagerEmployeeTransportFieldsController,
);
