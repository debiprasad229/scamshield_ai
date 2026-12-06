import type { NextFunction, Response } from "express";
import type { ApiSuccessResponse, UrlAnalysisResult, UrlAnalyzeRequest } from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { attachPersistenceMetadata } from "../scans/scans.service.js";
import { urlsService } from "./urls.service.js";

export async function analyzeUrlHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = req.body as UrlAnalyzeRequest;
    const rawResult = await urlsService.analyzeUrl(input);
    const result = await attachPersistenceMetadata({
      userId: req.authUser?.uid,
      scanType: "url",
      result: rawResult,
    });

    const payload: ApiSuccessResponse<UrlAnalysisResult> = {
      success: true,
      message: result.fallbackUsed
        ? "URL analyzed using deterministic fallback"
        : "URL analyzed using hybrid AI + deterministic detection",
      data: result,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
}
