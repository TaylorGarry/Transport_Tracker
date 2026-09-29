import type { Request, Response } from "express";
import * as assignmentService from "../services/assignmentService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListAssignmentsQuery } from "../validators/assignmentSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listAssignments = asyncHandler(async (req: Request, res: Response) => {
  const data = await assignmentService.listAssignments(req.query as unknown as ListAssignmentsQuery);
  res.json({ success: true, data });
});

export const getAssignment = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await assignmentService.getAssignmentById(getIdParam(req));
  res.json({ success: true, data: { assignment } });
});

export const createAssignment = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await assignmentService.createAssignment(req.body);
  res.status(201).json({ success: true, data: { assignment } });
});

export const updateAssignment = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await assignmentService.updateAssignment(getIdParam(req), req.body);
  res.json({ success: true, data: { assignment } });
});

export const deleteAssignment = asyncHandler(async (req: Request, res: Response) => {
  await assignmentService.deleteAssignment(getIdParam(req));
  res.status(204).send();
});
