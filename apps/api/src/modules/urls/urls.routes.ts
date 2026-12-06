import { Router } from "express";
import { urlAnalyzeRequestSchema } from "@scamshield/shared";
import { env } from "../../config/env.js";
import { optionalAuth } from "../../middleware/auth.js";
import { createRateLimitMiddleware } from "../../middleware/rate-limit.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { analyzeUrlHandler } from "./urls.controller.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("urls");

const urlAnalyzeRateLimiter = createRateLimitMiddleware({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
});

export const urlsRouter = Router();

urlsRouter.get("/status", getModuleStatus);

urlsRouter.post(
  "/analyze",
  optionalAuth,
  urlAnalyzeRateLimiter,
  validateRequest({ body: urlAnalyzeRequestSchema }),
  analyzeUrlHandler,
);

urlsRouter.all("*", notImplementedHandler);
