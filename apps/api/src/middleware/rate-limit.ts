import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/app-error.js";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  readonly windowMs: number;
  readonly maxRequests: number;
}

/**
 * Lightweight fixed-window in-memory rate limiter for API endpoints.
 */
export function createRateLimitMiddleware(options: RateLimitOptions) {
  const store = new Map<string, RateLimitEntry>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const clientKey = req.ip || req.socket.remoteAddress || "unknown";

    const existing = store.get(clientKey);
    if (!existing || now >= existing.resetAt) {
      store.set(clientKey, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.maxRequests - 1)));
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
      res.setHeader("X-RateLimit-Remaining", "0");
      next(
        new AppError({
          message: "Too many analysis requests. Please wait and try again.",
          statusCode: 429,
          code: "RATE_LIMIT_EXCEEDED",
        }),
      );
      return;
    }

    existing.count += 1;
    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.maxRequests - existing.count)));
    next();
  };
}
