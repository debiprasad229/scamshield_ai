import { Router } from "express";
import { emailAnalyzeRequestSchema } from "@scamshield/shared";
import { env } from "../../config/env.js";
import { optionalAuth } from "../../middleware/auth.js";
import { createRateLimitMiddleware } from "../../middleware/rate-limit.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { analyzeEmailHandler } from "./emails.controller.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("emails");

const emailAnalyzeRateLimiter = createRateLimitMiddleware({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
});

export const emailsRouter = Router();

emailsRouter.get("/status", getModuleStatus);

emailsRouter.post(
  "/analyze",
  optionalAuth,
  emailAnalyzeRateLimiter,
  validateRequest({ body: emailAnalyzeRequestSchema }),
  analyzeEmailHandler,
);

emailsRouter.all("*", notImplementedHandler);
