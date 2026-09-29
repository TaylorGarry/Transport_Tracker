import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as employeeController from "../controllers/employeeController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
} from "../validators/employeeSchemas";

export const employeeRoutes = Router();

employeeRoutes.use(requireAuth);

employeeRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_EMPLOYEES),
  validate({ query: listEmployeesQuerySchema }),
  employeeController.listEmployees,
);

employeeRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_EMPLOYEES),
  validate({ body: createEmployeeSchema }),
  employeeController.createEmployee,
);

employeeRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_EMPLOYEES),
  validate({ params: objectIdSchema }),
  employeeController.getEmployee,
);

employeeRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_EMPLOYEES),
  validate({ params: objectIdSchema, body: updateEmployeeSchema }),
  employeeController.updateEmployee,
);

employeeRoutes.patch(
  "/:id/status",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_EMPLOYEES),
  validate({ params: objectIdSchema, body: updateEmployeeStatusSchema }),
  employeeController.updateEmployeeStatus,
);
