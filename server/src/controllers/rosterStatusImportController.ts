import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { clientIp } from "./transportController";
import * as rosterStatusImportService from "../services/rosterStatusImportService";

export const importStatuses = asyncHandler(async (req: Request, res: Response) => {
  const rosterId = Array.isArray(req.params.id) ? req.params.id[0] : String(req.params.id);
  const data = await rosterStatusImportService.importRosterStatuses(rosterId, req.body, req.user!, clientIp(req));
  res.json({ success: true, data });
});
