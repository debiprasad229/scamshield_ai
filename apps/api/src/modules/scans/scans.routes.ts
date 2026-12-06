import { Router } from "express";
import { scanHistoryQuerySchema } from "@scamshield/shared";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate-request.js";
import { createModuleScaffold } from "../shared/module-placeholder.js";
import {
  deleteScanByIdHandler,
  getScanByIdHandler,
  listScansHandler,
} from "./scans.controller.js";

const { getModuleStatus, notImplementedHandler } = createModuleScaffold("scans");

const scanIdParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const scansRouter = Router();

scansRouter.get("/status", getModuleStatus);

scansRouter.get(
  "/",
  requireAuth,
  validateRequest({ query: scanHistoryQuerySchema }),
  listScansHandler,
);

scansRouter.get(
  "/:id",
  requireAuth,
  validateRequest({ params: scanIdParamsSchema }),
  getScanByIdHandler,
);

scansRouter.delete(
  "/:id",
  requireAuth,
  validateRequest({ params: scanIdParamsSchema }),
  deleteScanByIdHandler,
);

scansRouter.all("*", notImplementedHandler);
