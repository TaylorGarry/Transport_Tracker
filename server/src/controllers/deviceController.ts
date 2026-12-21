import type { Request, Response } from "express";
import * as deviceService from "../services/deviceService";
import { asyncHandler } from "../utils/asyncHandler";

export const list = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await deviceService.listDevices(req.query) }); });
export const stats = asyncHandler(async (_req: Request, res: Response) => { res.json({ success: true, data: await deviceService.deviceStats() }); });
export const detail = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: await deviceService.getDevice(req.params.id as string) }); });
export const history = asyncHandler(async (req: Request, res: Response) => { res.json({ success: true, data: { items: await deviceService.getDeviceHistory(req.params.id as string) } }); });
export const replace = asyncHandler(async (req: Request, res: Response) => {
  const actor = req.user!;
  const data = await deviceService.replaceDevice(req.params.id as string, req.body.reason, { id: actor.id, name: actor.name });
  res.json({ success: true, data, message: "The previous device has been revoked. Share the six-digit replacement code securely with the account holder; it expires in 10 minutes and allows five attempts." });
});
export const revoke = asyncHandler(async (req: Request, res: Response) => {
  const actor = req.user!;
  await deviceService.revokeDevice(req.params.id as string, req.body.reason, { id: actor.id, name: actor.name });
  res.json({ success: true, message: "Device revoked successfully." });
});
