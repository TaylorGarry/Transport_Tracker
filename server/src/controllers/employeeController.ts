
import type { Request, Response } from "express";
import * as employeeService from "../services/employeeService";
import { asyncHandler } from "../utils/asyncHandler";
import { listTaskManagerEmployeesQuerySchema } from "../validators/employeeSchemas";

const getIdParam = (req: Request): string => req.params.id as string;

export const listTaskManagerEmployeesController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listTaskManagerEmployeesQuerySchema.parse(req.query);
    const result = await employeeService.listTaskManagerEmployees(query);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const getTaskManagerEmployeeController = asyncHandler(
  async (req: Request, res: Response) => {
    const employee = await employeeService.getTaskManagerEmployeeById(getIdParam(req));

    res.status(200).json({
      success: true,
      data: { employee },
    });
  }
);

export const updateTaskManagerEmployeeTransportFieldsController = asyncHandler(
  async (req: Request, res: Response) => {
    const employee = await employeeService.updateTaskManagerEmployeeTransportFields(getIdParam(req), req.body);
    res.status(200).json({ success: true, data: { employee } });
  },
);

export const getTaskManagerEmployeeSummaryController = asyncHandler(
  async (_req: Request, res: Response) => {
    const summary = await employeeService.getTaskManagerEmployeeSummary();

    res.status(200).json({
      success: true,
      data: summary,
    });
  }
);

export const getMyTaskManagerProfileController = asyncHandler(async (req: Request, res: Response) => {
  if (req.user?.source !== "taskManager") {
    res.status(404).json({ success: false, message: "Employee profile not found.", code: "EMPLOYEE_NOT_FOUND" });
    return;
  }
  const employee = await employeeService.getMyTaskManagerProfile(req.user.id);
  res.status(200).json({ success: true, data: { employee } });
});
