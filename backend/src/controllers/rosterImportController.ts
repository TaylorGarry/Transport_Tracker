import type { Request, Response } from "express";
import * as rosterImportService from "../services/rosterImportService";
import { asyncHandler } from "../utils/asyncHandler";
import { clientIp } from "./transportController";

export const preview = asyncHandler(async (req: Request, res: Response) => {
  const data = await rosterImportService.previewRosterImport(req.body);
  res.json({ success: true, data });
});

export const confirm = asyncHandler(async (req: Request, res: Response) => {
  const data = await rosterImportService.confirmRosterImport(req.body, req.user!, clientIp(req));
  res.status(201).json({ success: true, data });
});
