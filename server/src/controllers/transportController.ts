import type { Request, Response } from "express";
import * as auditService from "../services/auditService";
import * as dailyTransportService from "../services/dailyTransportService";
import * as rosterEmailService from "../services/rosterEmailService";
import * as settingsService from "../services/settingsService";
import * as transportService from "../services/transportOperationService";
import * as transportQrService from "../services/transportQrService";
import * as transportTimelineService from "../services/transportTimelineService";
import * as rosterService from "../services/rosterService";
import * as tripLocationService from "../services/tripLocationService";
import { subscribeLiveTrackingEvents } from "../services/trackingLiveEvents";
import { asyncHandler } from "../utils/asyncHandler";

const getIdParam = (req: Request): string => req.params.id as string;

export const clientIp = (req: Request): string | undefined => {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return req.ip?.replace(/^::ffff:/, "");
};

export const startTrip = asyncHandler(async (req: Request, res: Response) => {
  const trip = await transportService.startTrip(req.body, req.user!, clientIp(req));
  res.status(201).json({ success: true, data: { trip } });
});

export const endTrip = asyncHandler(async (req: Request, res: Response) => {
  const trip = await transportService.endTrip(req.body, req.user!, clientIp(req));
  res.json({ success: true, data: { trip } });
});

export const updateLiveDriverLocation = asyncHandler(async (req: Request, res: Response) => {
  const result = await transportService.updateLiveDriverLocation(req.body, req.user!);
  res.json({ success: true, data: result });
});

export const streamLiveTracking = asyncHandler(async (_req: Request, res: Response) => {
  res.status(200).set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  res.write(`event: ready\ndata: ${JSON.stringify({ connectedAt: new Date().toISOString() })}\n\n`);
  let heartbeat: NodeJS.Timeout | undefined;
  let unsubscribe: () => void = () => {};
  const closeStream = () => {
    unsubscribe();
    if (heartbeat) clearInterval(heartbeat);
  };
  const write = (event: string, data: unknown) => {
    if (!res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)) {
      closeStream();
      res.end();
    }
  };
  unsubscribe = subscribeLiveTrackingEvents((event) => write("location", event));
  heartbeat = setInterval(() => write("heartbeat", Date.now()), 25_000);
  heartbeat.unref();
  res.on("close", closeStream);
});

export const getEmployeeLiveDriverLocations = asyncHandler(async (req: Request, res: Response) => {
  const employeeIdentifiers = [req.user?.employeeId, req.user?.email].filter(
    (identifier): identifier is string => Boolean(identifier?.trim()),
  );
  const rosterDate = new Date(`${String(req.query.rosterDate)}T00:00:00.000Z`);
  const locations = await rosterService.getEmployeeLiveDriverLocations(employeeIdentifiers, rosterDate);
  res.json({ success: true, data: { items: locations } });
});

export const listManagerTripLocationHistory = asyncHandler(async (req: Request, res: Response) => {
  const rosterDate = req.query.rosterDate
    ? new Date(`${String(req.query.rosterDate)}T00:00:00.000Z`)
    : undefined;
  const trips = await tripLocationService.listManagerTripsWithLocations(rosterDate);
  res.json({ success: true, data: { items: trips } });
});

export const getManagerTripLocationHistory = asyncHandler(async (req: Request, res: Response) => {
  const history = await tripLocationService.getManagerTripWithLocations(getIdParam(req));
  res.json({ success: true, data: history });
});

export const createEmployeeQr = asyncHandler(async (req: Request, res: Response) => {
  const qr = await transportQrService.issueEmployeeQr(req.body.assignmentId, req.body.stage, req.body.location, req.user!);
  res.status(201).json({ success: true, data: { qr } });
});

export const scanTransportQr = asyncHandler(async (req: Request, res: Response) => {
  const result = await transportQrService.scanTransportQr(req.body.token, req.body.location, req.user!, clientIp(req));
  res.json({ success: true, data: result });
});

export const employeeCalledInformed = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await transportService.employeeCalledInformed(req.body, req.user!, clientIp(req));
  res.json({ success: true, data: { assignment } });
});

export const settings = asyncHandler(async (_req: Request, res: Response) => {
  const businessRules = await settingsService.getBusinessRules();
  res.json({ success: true, data: { businessRules } });
});

export const createRequest = asyncHandler(async (req: Request, res: Response) => {
  const request = await transportService.createTransportRequest(req.body, req.user!, clientIp(req));
  res.status(201).json({ success: true, data: { request } });
});

export const listRequests = asyncHandler(async (req: Request, res: Response) => {
  const data = await transportService.listTransportRequests(req.query as any);
  res.json({ success: true, data });
});

export const reviewRequest = asyncHandler(async (req: Request, res: Response) => {
  const request = await transportService.reviewTransportRequest(getIdParam(req), req.body, req.user!, clientIp(req));
  res.json({ success: true, data: { request } });
});

export const listDailyRecords = asyncHandler(async (req: Request, res: Response) => {
  const data = await dailyTransportService.listDailyTransportRecords(req.query as any);
  res.json({ success: true, data });
});

export const listTransportTimeline = asyncHandler(async (req: Request, res: Response) => {
  const data = await transportTimelineService.listTransportTimeline(req.query as any);
  res.json({ success: true, data });
});

export const listAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const data = await auditService.listAuditLogs(req.query as any);
  res.json({ success: true, data });
});

export const listEmailLogs = asyncHandler(async (req: Request, res: Response) => {
  const data = await rosterEmailService.listEmailLogs(req.query as any);
  res.json({ success: true, data });
});

export const retryEmail = asyncHandler(async (req: Request, res: Response) => {
  const log = await rosterEmailService.retryEmailLog(getIdParam(req));
  res.json({ success: true, data: { emailLog: log } });
});
