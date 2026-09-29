import type { Request, Response } from "express";
import * as rosterService from "../services/rosterService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListRosterAssignmentsQuery } from "../validators/rosterAssignmentSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listRosterAssignments = asyncHandler(async (req: Request, res: Response) => {
  const data = await rosterService.listRosterAssignments(req.query as unknown as ListRosterAssignmentsQuery);
  res.json({ success: true, data });
});

export const createRosterAssignment = asyncHandler(async (req: Request, res: Response) => {
  const rosterAssignment = await rosterService.createRosterAssignment(req.body);
  res.status(201).json({ success: true, data: { rosterAssignment } });
});

export const createBulkRosterAssignments = asyncHandler(async (req: Request, res: Response) => {
  const data = await rosterService.createBulkRosterAssignments(req.body);
  res.status(201).json({ success: true, data });
});

export const updateRosterAssignment = asyncHandler(async (req: Request, res: Response) => {
  const rosterAssignment = await rosterService.updateRosterAssignment(getIdParam(req), req.body);
  res.json({ success: true, data: { rosterAssignment } });
});

export const deleteRosterAssignment = asyncHandler(async (req: Request, res: Response) => {
  await rosterService.deleteRosterAssignment(getIdParam(req));
  res.status(204).send();
});
