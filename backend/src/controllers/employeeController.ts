import type { Request, Response } from "express";
import * as employeeService from "../services/employeeService";
import { asyncHandler } from "../utils/asyncHandler";
import type { ListEmployeesQuery } from "../validators/employeeSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listEmployees = asyncHandler(async (req: Request, res: Response) => {
  const data = await employeeService.listEmployees(req.query as unknown as ListEmployeesQuery);
  res.json({ success: true, data });
});

export const getEmployee = asyncHandler(async (req: Request, res: Response) => {
  const employee = await employeeService.getEmployeeById(getIdParam(req));
  res.json({ success: true, data: { employee } });
});

export const createEmployee = asyncHandler(async (req: Request, res: Response) => {
  const employee = await employeeService.createEmployee(req.body);
  res.status(201).json({ success: true, data: { employee } });
});

export const updateEmployee = asyncHandler(async (req: Request, res: Response) => {
  const employee = await employeeService.updateEmployee(getIdParam(req), req.body);
  res.json({ success: true, data: { employee } });
});

export const updateEmployeeStatus = asyncHandler(async (req: Request, res: Response) => {
  const employee = await employeeService.updateEmployeeStatus(getIdParam(req), req.body.isActive);
  res.json({ success: true, data: { employee } });
});
