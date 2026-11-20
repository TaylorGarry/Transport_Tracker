import { Router } from "express";
import { ROLES } from "../constants/access";
import * as userController from "../controllers/userController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import {
  createUserSchemaWithEmployeeId,
  listUsersQuerySchema,
  updatePermissionsSchema,
  updateStatusSchema,
  updateUserSchema,
} from "../validators/userSchemas";

export const userRoutes = Router();

userRoutes.use(requireAuth);

userRoutes.get(
  "/summary",
  requireRole(ROLES.SUPER_ADMIN),
  userController.userSummary,
);

userRoutes.get(
  "/",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ query: listUsersQuerySchema }),
  userController.listUsers,
);
userRoutes.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ body: createUserSchemaWithEmployeeId }),
  userController.createUser,
);
userRoutes.get(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema }),
  userController.getUser,
);
userRoutes.patch(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema, body: updateUserSchema }),
  userController.updateUser,
);
userRoutes.patch(
  "/:id/status",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema, body: updateStatusSchema }),
  userController.updateUserStatus,
);
userRoutes.delete(
  "/:id",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema }),
  userController.deleteUser,
);
userRoutes.get(
  "/:id/permissions",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema }),
  userController.getUserPermissions,
);
userRoutes.put(
  "/:id/permissions",
  requireRole(ROLES.SUPER_ADMIN),
  validate({ params: objectIdSchema, body: updatePermissionsSchema }),
  userController.updateUserPermissions,
);
