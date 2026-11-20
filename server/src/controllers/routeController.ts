import type { Request, Response } from "express";
import * as routeService from "../services/routeService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListRoutesQuery } from "../validators/routeSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listRoutes = asyncHandler(async (req: Request, res: Response) => {
  const data = await routeService.listRoutes(req.query as unknown as ListRoutesQuery);
  res.json({ success: true, data });
});

export const getRoute = asyncHandler(async (req: Request, res: Response) => {
  const route = await routeService.getRouteById(getIdParam(req));
  res.json({ success: true, data: { route } });
});

export const createRoute = asyncHandler(async (req: Request, res: Response) => {
  const route = await routeService.createRoute(req.body);
  res.status(201).json({ success: true, data: { route } });
});

export const updateRoute = asyncHandler(async (req: Request, res: Response) => {
  const route = await routeService.updateRoute(getIdParam(req), req.body);
  res.json({ success: true, data: { route } });
});

export const updateRouteStatus = asyncHandler(async (req: Request, res: Response) => {
  const route = await routeService.updateRouteStatus(getIdParam(req), req.body.isActive);
  res.json({ success: true, data: { route } });
});

// Delete route
export const deleteRoute = asyncHandler(async (req: Request, res: Response) => {
  await routeService.deleteRoute(getIdParam(req));

  res.json({
    success: true,
    message: "Route deleted successfully.",
  });
});