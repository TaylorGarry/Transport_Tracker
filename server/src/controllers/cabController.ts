import type { Request, Response } from "express";
import * as cabService from "../services/cabService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListCabsQuery } from "../validators/cabSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listCabs = asyncHandler(async (req: Request, res: Response) => {
  const data = await cabService.listCabs(req.query as unknown as ListCabsQuery);
  res.json({ success: true, data });
});

export const getCab = asyncHandler(async (req: Request, res: Response) => {
  const cab = await cabService.getCabById(getIdParam(req));
  res.json({ success: true, data: { cab } });
});

export const createCab = asyncHandler(async (req: Request, res: Response) => {
  const cab = await cabService.createCab(req.body);
  res.status(201).json({ success: true, data: { cab } });
});

export const updateCab = asyncHandler(async (req: Request, res: Response) => {
  const cab = await cabService.updateCab(getIdParam(req), req.body);
  res.json({ success: true, data: { cab } });
});

export const updateCabStatus = asyncHandler(async (req: Request, res: Response) => {
  const cab = await cabService.updateCabStatus(getIdParam(req), req.body.isActive);
  res.json({ success: true, data: { cab } });
});

export const deleteCab = asyncHandler(async (req: Request, res: Response) => {
  await cabService.deleteCab(getIdParam(req));

  res.json({
    success: true,
    message: "Cab deleted successfully.",
  });
});