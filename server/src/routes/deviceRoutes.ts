import { Router } from "express";
import { z } from "zod";
import { ROLES } from "../constants/access";
import * as controller from "../controllers/deviceController";
import { requireAuth, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";

export const deviceRoutes = Router();
deviceRoutes.use(requireAuth, requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER));
deviceRoutes.get("/dashboard/stats", controller.stats);
const optionalQuery = (schema: z.ZodType) => z.preprocess((value) => value === "" ? undefined : value, schema.optional());
deviceRoutes.get("/", validate({ query: z.object({ search: optionalQuery(z.string()), status: optionalQuery(z.enum(["active", "revoked", "replaced"])), deviceType: optionalQuery(z.enum(["desktop", "laptop", "tablet", "mobile", "unknown"])), page: z.coerce.number().int().positive().optional(), limit: z.coerce.number().int().positive().max(100).optional() }) }), controller.list);
deviceRoutes.get("/:id/history", validate({ params: objectIdSchema }), controller.history);
deviceRoutes.get("/:id", validate({ params: objectIdSchema }), controller.detail);
deviceRoutes.post("/:id/replace", validate({ params: objectIdSchema, body: z.object({ reason: z.string().trim().min(5).max(500) }) }), controller.replace);
deviceRoutes.post("/:id/revoke", validate({ params: objectIdSchema, body: z.object({ reason: z.string().trim().min(5).max(500) }) }), controller.revoke);
