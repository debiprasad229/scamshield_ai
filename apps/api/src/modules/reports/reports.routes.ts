import { Router, type RequestHandler } from "express";
import { createScamReportRequestSchema, scamReportListQuerySchema } from "@scamshield/shared";
import { requireAuth } from "../../middleware/auth.js";
import { createRateLimitMiddleware } from "../../middleware/rate-limit.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import { createReportsController } from "./reports.controller.js";
import { reportsService, type ReportsService } from "./reports.service.js";

export interface ReportsRouterOptions {
  authMiddleware?: RequestHandler;
  service?: ReportsService;
  createRateLimiter?: RequestHandler;
}

const defaultReportRateLimiter = createRateLimitMiddleware({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
});

export function createReportsRouter(options: ReportsRouterOptions = {}): Router {
  const { getModuleStatus } = createModuleScaffold("reports");
  const auth = options.authMiddleware ?? requireAuth;
  const controller = createReportsController(options.service ?? reportsService);
  const submitRateLimiter = options.createRateLimiter ?? defaultReportRateLimiter;

  const router = Router();

  router.get("/status", getModuleStatus);

  router.post(
    "/",
    auth,
    submitRateLimiter,
    validateRequest({ body: createScamReportRequestSchema }),
    controller.createReportHandler,
  );

  router.get(
    "/",
    auth,
    validateRequest({ query: scamReportListQuerySchema }),
    controller.listReportsHandler,
  );

  router.get("/:id", auth, controller.getReportByIdHandler);
  router.delete("/:id", auth, controller.deleteReportByIdHandler);

  return router;
}

export const reportsRouter = createReportsRouter();
