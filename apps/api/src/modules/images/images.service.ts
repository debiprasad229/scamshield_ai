import fs from "node:fs/promises";
import type { ImageAnalysisResult } from "@scamshield/shared";
import type { ImageAiService } from "../../ai/services/image-ai.service.js";
import { analyzeImageHybrid } from "../../detection/hybrid/hybrid-image-aggregator.js";
import type { OcrProvider } from "../../detection/images/ocr.provider.js";

export async function cleanupTempFile(filePath: string | undefined): Promise<void> {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return;
    }
  }
}

export const imagesService = {
  async analyzeImageBuffer(
    params: {
      readonly buffer: Buffer;
      readonly mimeType: string;
      readonly originalName: string;
    },
    deps?: {
      ocrProvider?: OcrProvider;
      aiService?: ImageAiService;
    },
  ): Promise<ImageAnalysisResult> {
    return analyzeImageHybrid(params, deps);
  },
};
