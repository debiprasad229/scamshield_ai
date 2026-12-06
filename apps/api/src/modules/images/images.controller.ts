import fs from "node:fs/promises";
import type { NextFunction, Response } from "express";
import type { ApiSuccessResponse, ImageAnalysisResult } from "@scamshield/shared";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../utils/app-error.js";
import { attachPersistenceMetadata } from "../scans/scans.service.js";
import { cleanupTempFile, imagesService } from "./images.service.js";

export async function analyzeImageHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const filePath = req.file?.path;

  try {
    if (!req.file) {
      throw new AppError({
        message: "Screenshot image file ('image' field) is required.",
        statusCode: 400,
        code: "IMAGE_FILE_REQUIRED",
      });
    }

    const buffer = await fs.readFile(req.file.path);
    const rawResult = await imagesService.analyzeImageBuffer({
      buffer,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
    });
    const result = await attachPersistenceMetadata({
      userId: req.authUser?.uid,
      scanType: "image",
      result: rawResult,
    });

    const payload: ApiSuccessResponse<ImageAnalysisResult> = {
      success: true,
      message: result.fallbackUsed
        ? "Screenshot analyzed using OCR + deterministic fallback"
        : "Screenshot analyzed using OCR + deterministic + Gemini Vision",
      data: result,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    };

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  } finally {
    await cleanupTempFile(filePath);
  }
}
