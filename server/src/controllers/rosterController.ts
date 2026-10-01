// import type { Request, Response } from "express";
// import * as rosterService from "../services/rosterService";
// import { clientIp } from "./transportController";
// import { asyncHandler } from "../utils/asyncHandler";
// import type { ListRostersQuery } from "../validators/rosterSchemas";

// const getIdParam = (req: Request): string => req.params.id as string;

// const parseRosterDate = (value: string): Date => {
//   if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
//     const [year, month, day] = value.split("-").map(Number);
//     return new Date(year, month - 1, day);
//   }
//   return new Date(value);
// };

// export const listRosters = asyncHandler(async (req: Request, res: Response) => {
//   const data = await rosterService.listRosters(req.query as unknown as ListRostersQuery);
//   res.json({ success: true, data });
// });

// export const getRoster = asyncHandler(async (req: Request, res: Response) => {
//   const roster = await rosterService.getRosterById(getIdParam(req));
//   res.json({ success: true, data: roster });
// });

// export const createRoster = asyncHandler(async (req: Request, res: Response) => {
//   const roster = await rosterService.createRoster(req.body, req.user!.id);
//   res.status(201).json({ success: true, data: { roster } });
// });

// export const deleteRoster = asyncHandler(async (req: Request, res: Response) => {
//   await rosterService.deleteRoster(getIdParam(req), req.user!, clientIp(req));
//   res.status(204).send();
// });

// export const updateRoster = asyncHandler(async (req: Request, res: Response) => {
//   const roster = await rosterService.updateRoster(getIdParam(req), req.body);
//   res.json({ success: true, data: { roster } });
// });

// export const publishRoster = asyncHandler(async (req: Request, res: Response) => {
//   const roster = await rosterService.publishRoster(getIdParam(req), req.user!, clientIp(req));
//   res.json({ success: true, data: { roster } });
// });

// export const driverDashboard = asyncHandler(async (req: Request, res: Response) => {
//   const rosterDate = req.query.rosterDate ? parseRosterDate(String(req.query.rosterDate)) : new Date();
//   const data = await rosterService.getDriverDashboard(req.user!.id, rosterDate);
//   res.json({ success: true, data });
// });

// export const employeeDashboard = asyncHandler(async (req: Request, res: Response) => {
//   const employeeId = req.user?.employeeId ?? "";
//   const rosterDate = req.query.rosterDate ? parseRosterDate(String(req.query.rosterDate)) : undefined;
//   const data = await rosterService.getEmployeeDashboard(employeeId, rosterDate);
//   res.json({ success: true, data });
// });

// export const managerSummary = asyncHandler(async (req: Request, res: Response) => {
//   const rosterDate = req.query.rosterDate ? parseRosterDate(String(req.query.rosterDate)) : new Date();
//   const data = await rosterService.getManagerSummary(rosterDate);
//   res.json({ success: true, data });
// });





import type { Request, Response } from "express";
import * as rosterService from "../services/rosterService";
import { clientIp } from "./transportController";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListRostersQuery } from "../validators/rosterSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

const parseRosterDate = (value: string): Date => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }
  return new Date(value);
};

export const listRosters = asyncHandler(async (req: Request, res: Response) => {
  const data = await rosterService.listRosters(req.query as unknown as ListRostersQuery);
  res.json({ success: true, data });
});

export const getRoster = asyncHandler(async (req: Request, res: Response) => {
  const roster = await rosterService.getRosterById(getIdParam(req));
  res.json({ success: true, data: roster });
});

export const createRoster = asyncHandler(async (req: Request, res: Response) => {
  const roster = await rosterService.createRoster(req.body, req.user!.id);
  res.status(201).json({ success: true, data: { roster } });
});

export const deleteRoster = asyncHandler(async (req: Request, res: Response) => {
  await rosterService.deleteRoster(getIdParam(req), req.user!, clientIp(req));
  res.status(204).send();
});

export const updateRoster = asyncHandler(async (req: Request, res: Response) => {
  const roster = await rosterService.updateRoster(getIdParam(req), req.body);
  res.json({ success: true, data: { roster } });
});

export const publishRoster = asyncHandler(async (req: Request, res: Response) => {
  const roster = await rosterService.publishRoster(getIdParam(req), req.user!, clientIp(req));
  res.json({ success: true, data: { roster } });
});

export const driverDashboard = asyncHandler(async (req: Request, res: Response) => {
  const rosterDate = req.query.rosterDate ? parseRosterDate(String(req.query.rosterDate)) : new Date();
  const data = await rosterService.getDriverDashboard(req.user!.id, rosterDate);
  res.json({ success: true, data });
});

export const employeeDashboard = asyncHandler(async (req: Request, res: Response) => {
  const employeeId = req.user?.employeeId ?? "";
  const rosterDate = req.query.rosterDate ? parseRosterDate(String(req.query.rosterDate)) : undefined;
  const data = await rosterService.getEmployeeDashboard(employeeId, rosterDate);
  res.json({ success: true, data });
});

export const managerSummary = asyncHandler(async (req: Request, res: Response) => {
  const rosterDate = req.query.rosterDate ? parseRosterDate(String(req.query.rosterDate)) : new Date();
  const data = await rosterService.getManagerSummary(rosterDate);
  res.json({ success: true, data });
});
