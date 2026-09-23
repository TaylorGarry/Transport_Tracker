import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, "NOT_FOUND"));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  let apiError =
    error instanceof ApiError
      ? error
      : new ApiError(500, "Something went wrong.", "INTERNAL_SERVER_ERROR");

  if (error instanceof mongoose.Error.ValidationError) {
    apiError = new ApiError(400, "Validation failed.", "VALIDATION_ERROR", error.errors);
  }

  if (typeof error?.code === "number" && error.code === 11000) {
    apiError = new ApiError(409, "Duplicate value already exists.", "DUPLICATE_VALUE", error.keyValue);
  }

  res.status(apiError.statusCode).json({
    success: false,
    message: apiError.message,
    code: apiError.code,
    ...(apiError.details ? { details: apiError.details } : {}),
    ...(env.nodeEnv === "production" ? {} : { stack: error.stack }),
  });
};
