import { Router } from "express";
import { messageAnalyzeRequestSchema } from "@scamshield/shared";
import { env } from "../../config/env.js";
import { optionalAuth } from "../../middleware/auth.js";
import { createRateLimitMiddleware } from "../../middleware/rate-limit.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { analyzeMessageHandler } from "./messages.controller.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("messages");

const messageAnalyzeRateLimiter = createRateLimitMiddleware({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
});

export const messagesRouter = Router();

messagesRouter.get("/status", getModuleStatus);

messagesRouter.post(
  "/analyze",
  optionalAuth,
  messageAnalyzeRateLimiter,
  validateRequest({ body: messageAnalyzeRequestSchema }),
  analyzeMessageHandler,
);

messagesRouter.all("*", notImplementedHandler);
