import type { NextFunction, Response } from "express";
import type {
  ApiSuccessResponse,
  EmailAnalysisResult,
  EmailAnalyzeRequest,
} from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { attachPersistenceMetadata } from "../scans/scans.service.js";
import { emailsService } from "./emails.service.js";

export async function analyzeEmailHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as EmailAnalyzeRequest;
    const rawResult = await emailsService.analyzeEmail(input);
    const result = await attachPersistenceMetadata({
      userId: req.authUser?.uid,
      scanType: "email",
      result: rawResult,
    });

    const payload: ApiSuccessResponse<EmailAnalysisResult> = {
      success: true,
      message: result.fallbackUsed
        ? "Email analyzed using deterministic fallback"
        : "Email analyzed using hybrid AI + deterministic detection",
      data: result,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}
