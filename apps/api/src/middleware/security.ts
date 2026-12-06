import cors from "cors";
import helmet from "helmet";
import type { RequestHandler } from "express";
import { getAllowedOrigins } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export const securityHeadersMiddleware: RequestHandler = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
});

export function createCorsMiddleware(): RequestHandler {
  const allowedOrigins = getAllowedOrigins();

  return cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(
        new AppError({
          message: "Origin not allowed by CORS policy",
          statusCode: 403,
          code: "CORS_FORBIDDEN",
        }),
      );
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
    credentials: true,
    maxAge: 600,
  });
}
