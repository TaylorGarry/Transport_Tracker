import type { Request, Response } from "express";
import * as shiftService from "../services/shiftService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListShiftsQuery } from "../validators/shiftSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listShifts = asyncHandler(async (req: Request, res: Response) => {
  const data = await shiftService.listShifts(req.query as unknown as ListShiftsQuery);
  res.json({ success: true, data });
});

export const getShift = asyncHandler(async (req: Request, res: Response) => {
  const shift = await shiftService.getShiftById(getIdParam(req));
  res.json({ success: true, data: { shift } });
});

export const createShift = asyncHandler(async (req: Request, res: Response) => {
  const shift = await shiftService.createShift(req.body);
  res.status(201).json({ success: true, data: { shift } });
});

export const updateShift = asyncHandler(async (req: Request, res: Response) => {
  const shift = await shiftService.updateShift(getIdParam(req), req.body);
  res.json({ success: true, data: { shift } });
});

export const updateShiftStatus = asyncHandler(async (req: Request, res: Response) => {
  const shift = await shiftService.updateShiftStatus(getIdParam(req), req.body.isActive);
  res.json({ success: true, data: { shift } });
});
