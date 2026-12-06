import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";

export interface RequestWithId extends Request {
  requestId?: string;
}

/**
 * Logs safe HTTP request metadata without capturing bodies, query parameters,
 * cookies, or authorization headers.
 */
export function requestLogger(req: RequestWithId, res: Response, next: NextFunction): void {
  const incomingId = req.header("x-request-id");
  const requestId =
    typeof incomingId === "string" && incomingId.trim().length > 0
      ? incomingId.trim().slice(0, 64)
      : randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  const startedAt = process.hrtime.bigint();

  res.on("finish", () => {
    if (env.LOG_LEVEL === "silent") {
      return;
    }

    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const safePath = req.baseUrl ? `${req.baseUrl}${req.path}` : req.path;

    const logEntry = {
      timestamp: new Date().toISOString(),
      requestId,
      method: req.method,
      path: safePath,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    };

    if (res.statusCode >= 500) {
      console.error(JSON.stringify(logEntry));
    } else if (res.statusCode >= 400 && (env.LOG_LEVEL === "warn" || env.LOG_LEVEL === "info" || env.LOG_LEVEL === "debug")) {
      console.warn(JSON.stringify(logEntry));
    } else if (env.LOG_LEVEL === "info" || env.LOG_LEVEL === "debug") {
      console.info(JSON.stringify(logEntry));
    }
  });

  next();
}
