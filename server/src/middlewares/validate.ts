import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { ApiError } from "../utils/apiError";

interface Schemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export const validate =
  (schemas: Schemas) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const details: Record<string, unknown> = {};

    for (const [key, schema] of Object.entries(schemas)) {
      if (!schema) continue;
      const source = req[key as keyof Pick<Request, "body" | "query" | "params">];
      const result = schema.safeParse(source);
      if (!result.success) {
        details[key] = result.error.flatten();
      } else {
        Object.assign(source as object, result.data);
      }
    }

    if (Object.keys(details).length > 0) {
      next(new ApiError(400, "Request validation failed.", "VALIDATION_ERROR", details));
      return;
    }

    next();
  };
