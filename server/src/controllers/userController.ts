import type { Request, Response } from "express";
import { PERMISSIONS } from "../constants/access";
import * as userService from "../services/userService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListUsersQuery } from "../validators/userSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const data = await userService.listUsers(req.query as unknown as ListUsersQuery);
  res.json({ success: true, data });
});

export const userSummary = asyncHandler(async (_req: Request, res: Response) => {
  const summary = await userService.getUserSummary();
  res.json({ success: true, data: summary });
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const id = getIdParam(req);
  const user = await userService.getUserById(id);
  res.json({ success: true, data: { user } });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ success: true, data: { user } });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const id = getIdParam(req);
  const user = await userService.updateUser(id, req.body);
  res.json({ success: true, data: { user } });
});

export const updateUserStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = getIdParam(req);
  const user = await userService.updateUserStatus(id, req.body.isActive);
  res.json({ success: true, data: { user } });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const id = getIdParam(req);
  await userService.deleteUser(id);
  res.status(204).send();
});

export const listPermissions = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: { permissions: Object.values(PERMISSIONS) } });
});

export const getUserPermissions = asyncHandler(async (req: Request, res: Response) => {
  const id = getIdParam(req);
  const user = await userService.getUserById(id);
  res.json({ success: true, data: { permissions: user.permissions } });
});

export const updateUserPermissions = asyncHandler(async (req: Request, res: Response) => {
  const id = getIdParam(req);
  const user = await userService.updateUserPermissions(id, req.body.permissions);
  res.json({ success: true, data: { user } });
});
