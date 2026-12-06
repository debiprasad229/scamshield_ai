import { Router } from "express";
import { detectionAnalyzeRequestSchema } from "@scamshield/shared";
import { validateRequest } from "../../middleware/validate-request.js";
import { analyzeDetectionHandler } from "./detection.controller.js";

export const detectionRouter = Router();

detectionRouter.post(
  "/analyze",
  validateRequest({ body: detectionAnalyzeRequestSchema }),
  analyzeDetectionHandler,
);
