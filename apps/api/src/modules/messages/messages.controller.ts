import type { NextFunction, Response } from "express";
import type {
  ApiSuccessResponse,
  DetectionResult,
  MessageAnalyzeRequest,
} from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { attachPersistenceMetadata } from "../scans/scans.service.js";
import { messagesService } from "./messages.service.js";

export async function analyzeMessageHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as MessageAnalyzeRequest;
    const rawResult = await messagesService.analyzeMessage(input);
    const result = await attachPersistenceMetadata({
      userId: req.authUser?.uid,
      scanType: "message",
      result: rawResult,
    });

    const payload: ApiSuccessResponse<DetectionResult> = {
      success: true,
      message: result.fallbackUsed
        ? "Message analyzed using deterministic fallback"
        : "Message analyzed using hybrid AI + deterministic detection",
      data: result,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}
