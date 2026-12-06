import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../utils/app-error.js";

export interface RequestValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

/**
 * Validates request body, query, and route params using Zod schemas.
 */
export function validateRequest(schemas: RequestValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const parsed = schemas.params.safeParse(req.params);
        if (!parsed.success) {
          throw new AppError({
            message: "Invalid route parameters",
            statusCode: 400,
            code: "VALIDATION_ERROR",
            details: parsed.error.issues.map((issue) => ({
              field: `params.${issue.path.join(".")}`,
              message: issue.message,
              code: issue.code,
            })),
          });
        }
        req.params = parsed.data as Record<string, string>;
      }

      if (schemas.query) {
        const parsed = schemas.query.safeParse(req.query);
        if (!parsed.success) {
          throw new AppError({
            message: "Invalid query parameters",
            statusCode: 400,
            code: "VALIDATION_ERROR",
            details: parsed.error.issues.map((issue) => ({
              field: `query.${issue.path.join(".")}`,
              message: issue.message,
              code: issue.code,
            })),
          });
        }
        req.query = parsed.data as Request["query"];
      }

      if (schemas.body) {
        const parsed = schemas.body.safeParse(req.body);
        if (!parsed.success) {
          throw new AppError({
            message: "Invalid request body",
            statusCode: 400,
            code: "VALIDATION_ERROR",
            details: parsed.error.issues.map((issue) => ({
              field: `body.${issue.path.join(".")}`,
              message: issue.message,
              code: issue.code,
            })),
          });
        }
        req.body = parsed.data;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
