import type { Request, Response } from "express";
import * as driverService from "../services/driverService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListDriversQuery } from "../validators/driverSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listDrivers = asyncHandler(async (req: Request, res: Response) => {
  const data = await driverService.listDrivers(req.query as unknown as ListDriversQuery);
  res.json({ success: true, data });
});

export const driverSummary = asyncHandler(async (_req: Request, res: Response) => {
  const summary = await driverService.getDriverSummary();
  res.json({ success: true, data: summary });
});

export const getDriver = asyncHandler(async (req: Request, res: Response) => {
  const driver = await driverService.getDriverById(getIdParam(req));
  res.json({ success: true, data: { driver } });
});

export const createDriver = asyncHandler(async (req: Request, res: Response) => {
  const driver = await driverService.createDriver(req.body);
  res.status(201).json({ success: true, data: { driver } });
});

export const updateDriver = asyncHandler(async (req: Request, res: Response) => {
  const driver = await driverService.updateDriver(getIdParam(req), req.body);
  res.json({ success: true, data: { driver } });
});

export const updateDriverStatus = asyncHandler(async (req: Request, res: Response) => {
  const driver = await driverService.updateDriverStatus(getIdParam(req), req.body.isActive);
  res.json({ success: true, data: { driver } });
});

export const deleteDriver = asyncHandler(async (req: Request, res: Response) => {
  await driverService.deleteDriver(getIdParam(req));
  res.status(204).send();
});
