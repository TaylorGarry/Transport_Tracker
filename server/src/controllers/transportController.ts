import type { Request, Response } from "express";
import * as auditService from "../services/auditService";
import * as dailyTransportService from "../services/dailyTransportService";
import * as rosterEmailService from "../services/rosterEmailService";
import * as settingsService from "../services/settingsService";
import * as transportService from "../services/transportOperationService";
import * as transportQrService from "../services/transportQrService";
import * as transportTimelineService from "../services/transportTimelineService";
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

/* Legacy OTP controller handlers are paused during the QR rollout.
export const generateOtp = asyncHandler(async (req: Request, res: Response) => {
  console.log("[OTP_TRACE] API request received", {
    at: new Date().toISOString(),
    pid: process.pid,
    method: req.method,
    path: req.originalUrl,
    requestId: req.get("x-request-id"),
    userId: req.user?.id,
    role: req.user?.role,
    ip: clientIp(req),
    body: {
      assignmentId: req.body?.assignmentId,
      tripType: req.body?.tripType,
      otpPurpose: req.body?.otpPurpose,
    },
  });

  try {
    const otp = await transportService.generateOtp(req.body, req.user!, clientIp(req));
    console.log("[OTP_TRACE] API request completed", {
      at: new Date().toISOString(),
      pid: process.pid,
      requestId: req.get("x-request-id"),
      userId: req.user?.id,
      assignmentId: req.body?.assignmentId,
      tripType: req.body?.tripType,
      otpPurpose: req.body?.otpPurpose,
      otpId: otp.otpId,
      emailSent: otp.emailSent,
    });
    res.status(201).json({ success: true, data: { otp } });
  } catch (error) {
    console.error("[OTP_TRACE] API request failed", {
      at: new Date().toISOString(),
      pid: process.pid,
      requestId: req.get("x-request-id"),
      userId: req.user?.id,
      assignmentId: req.body?.assignmentId,
      tripType: req.body?.tripType,
      otpPurpose: req.body?.otpPurpose,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await transportService.verifyOtp(req.body, req.user!, clientIp(req));
  res.json({ success: true, data: { assignment } });
});

*/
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

export const officeIps = asyncHandler(async (_req: Request, res: Response) => {
  const ips = await settingsService.getOfficeIps();
  const businessRules = await settingsService.getBusinessRules();
  res.json({ success: true, data: { ips, businessRules } });
});

export const updateOfficeIps = asyncHandler(async (req: Request, res: Response) => {
  const ips = await settingsService.setOfficeIps(req.body.ips, req.user!, clientIp(req));
  res.json({ success: true, data: { ips } });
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
