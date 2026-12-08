import { Router } from "express";
import { PERMISSIONS, ROLES } from "../constants/access";
import * as transportController from "../controllers/transportController";
import { requireAuth, requirePermission, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { objectIdSchema } from "../validators/common";
import { z } from "zod";
import {
  createTransportRequestSchema,
  employeeInformedSchema,
  endTripSchema,
  listQuerySchema,
  reviewTransportRequestSchema,
  startTripSchema,
} from "../validators/transportSchemas";

export const transportRoutes = Router();

transportRoutes.use(requireAuth);

transportRoutes.post("/driver/trips/start", requireRole(ROLES.DRIVER), validate({ body: startTripSchema }), transportController.startTrip);
transportRoutes.post("/driver/trips/end", requireRole(ROLES.DRIVER), validate({ body: endTripSchema }), transportController.endTrip);
transportRoutes.post("/driver/location", requireRole(ROLES.DRIVER), validate({ body: startTripSchema.extend({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), accuracy: z.number().nonnegative().optional() }) }), transportController.updateLiveDriverLocation);
transportRoutes.get("/employee/live-locations", requireRole(ROLES.EMPLOYEE), validate({ query: z.object({ rosterDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }) }), transportController.getEmployeeLiveDriverLocations);
transportRoutes.get("/location-history", requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER), validate({ query: z.object({ rosterDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }) }), transportController.listManagerTripLocationHistory);
transportRoutes.get("/location-history/:id", requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER), validate({ params: objectIdSchema }), transportController.getManagerTripLocationHistory);
// Legacy OTP endpoints remain commented out while QR verification is active.
// transportRoutes.post("/driver/otp/generate", requireRole(ROLES.DRIVER), validate({ body: generateOtpSchema }), transportController.generateOtp);
// transportRoutes.post("/driver/otp/verify", requireRole(ROLES.DRIVER), validate({ body: verifyOtpSchema }), transportController.verifyOtp);
transportRoutes.post("/employee/qr", requireRole(ROLES.EMPLOYEE), validate({ body: z.object({ assignmentId: objectIdSchema.shape.id, stage: z.enum(["START_PICKUP", "END_PICKUP", "START_DROP", "END_DROP"]), location: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), accuracy: z.number().nonnegative().optional() }) }) }), transportController.createEmployeeQr);
transportRoutes.post("/driver/qr/scan", requireRole(ROLES.DRIVER), validate({ body: z.object({ token: z.string().min(1), location: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), accuracy: z.number().nonnegative().optional() }) }) }), transportController.scanTransportQr);
transportRoutes.post(
  "/driver/employee-informed",
  requireRole(ROLES.DRIVER),
  validate({ body: employeeInformedSchema }),
  transportController.employeeCalledInformed,
);

transportRoutes.get(
  "/settings",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  transportController.settings,
);

transportRoutes.post(
  "/requests",
  requireRole(ROLES.EMPLOYEE),
  validate({ body: createTransportRequestSchema }),
  transportController.createRequest,
);
transportRoutes.get(
  "/requests",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  validate({ query: listQuerySchema }),
  transportController.listRequests,
);
transportRoutes.patch(
  "/requests/:id",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  validate({ params: objectIdSchema, body: reviewTransportRequestSchema }),
  transportController.reviewRequest,
);

transportRoutes.get(
  "/daily-records",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.VIEW_DAILY_RECORDS),
  validate({ query: listQuerySchema }),
  transportController.listDailyRecords,
);
transportRoutes.get(
  "/timeline",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  validate({ query: listQuerySchema }),
  transportController.listTransportTimeline,
);
transportRoutes.get(
  "/audit",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.VIEW_AUDIT_HISTORY),
  validate({ query: listQuerySchema }),
  transportController.listAuditLogs,
);
transportRoutes.get(
  "/emails",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ query: listQuerySchema }),
  transportController.listEmailLogs,
);
transportRoutes.post(
  "/emails/:id/retry",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TRANSPORT_MANAGER),
  requirePermission(PERMISSIONS.MANAGE_ROSTERS),
  validate({ params: objectIdSchema }),
  transportController.retryEmail,
);
