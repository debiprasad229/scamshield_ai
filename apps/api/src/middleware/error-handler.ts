import type { NextFunction, Request, Response } from "express";
import type { ApiErrorResponse } from "@scamshield/shared";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";
import type { RequestWithId } from "./request-logger.js";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError({
      message: `Route not found: ${req.method} ${req.path}`,
      statusCode: 404,
      code: "ROUTE_NOT_FOUND",
    }),
  );
}

export function errorHandler(
  err: unknown,
  req: RequestWithId,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.requestId;

  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      success: false,
      message: err.message,
      code: err.code,
      ...(requestId ? { requestId } : {}),
      ...(err.details ? { details: err.details } : {}),
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof SyntaxError && "body" in err) {
    const payload: ApiErrorResponse = {
      success: false,
      message: "Malformed JSON request payload",
      code: "INVALID_JSON",
      ...(requestId ? { requestId } : {}),
    };
    res.status(400).json(payload);
    return;
  }

  const unexpectedMessage =
    env.NODE_ENV === "development" && err instanceof Error
      ? err.message
      : "An unexpected internal server error occurred";

  if (env.LOG_LEVEL !== "silent") {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId,
        errorName: err instanceof Error ? err.name : "UnknownError",
        message: err instanceof Error ? err.message : "Unknown error",
      }),
    );
  }

  const payload: ApiErrorResponse = {
    success: false,
    message: unexpectedMessage,
    code: "INTERNAL_SERVER_ERROR",
    ...(requestId ? { requestId } : {}),
  };

  res.status(500).json(payload);
}
