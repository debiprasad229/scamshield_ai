import type { Response } from "express";
import type {
  ApiSuccessResponse,
  DetectionAnalyzeRequest,
  DetectionResult,
} from "@scamshield/shared";
import type { RequestWithId } from "../../middleware/request-logger.js";
import { detectionService } from "./detection.service.js";

export function analyzeDetectionHandler(req: RequestWithId, res: Response): void {
  const input = req.body as DetectionAnalyzeRequest;
  const result = detectionService.analyzeText(input);

  const payload: ApiSuccessResponse<DetectionResult> = {
    success: true,
    message: "Detection analysis completed",
    data: result,
    ...(req.requestId ? { requestId: req.requestId } : {}),
  };

  res.status(200).json(payload);
}
