import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as routeController from "../controllers/routeController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createRouteSchema,
  listRoutesQuerySchema,
  updateRouteSchema,
  updateRouteStatusSchema,
} from "../validators/routeSchemas";

export const routeRoutes = Router();

routeRoutes.use(requireAuth);

routeRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROUTES),
  validate({ query: listRoutesQuerySchema }),
  routeController.listRoutes,
);

routeRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROUTES),
  validate({ body: createRouteSchema }),
  routeController.createRoute,
);

routeRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROUTES),
  validate({ params: objectIdSchema }),
  routeController.getRoute,
);

routeRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROUTES),
  validate({ params: objectIdSchema, body: updateRouteSchema }),
  routeController.updateRoute,
);

routeRoutes.patch(
  "/:id/status",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROUTES),
  validate({ params: objectIdSchema }),
  validate({ body: updateRouteStatusSchema }),
  routeController.updateRouteStatus,
);

// Delete route
routeRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROUTES),
  validate({ params: objectIdSchema }),
  routeController.deleteRoute,
);