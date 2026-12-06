import type { OcrExtractionResult } from "@scamshield/shared";
import { createWorker } from "tesseract.js";
import { env } from "../../config/env.js";

export interface OcrProviderOutcome {
  readonly extractedText: string;
  readonly meta: OcrExtractionResult;
}

export interface OcrProvider {
  extractText(imageBuffer: Buffer, timeoutMs?: number): Promise<OcrProviderOutcome>;
}

const LOW_CONFIDENCE_THRESHOLD = 45;

function buildPreview(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 400) return cleaned;
  return `${cleaned.slice(0, 397)}...`;
}

/**
 * Bounded OCR extraction provider backed by Tesseract.js.
 * Always terminates its worker and never leaves orphaned processes.
 */
export class TesseractOcrProvider implements OcrProvider {
  async extractText(
    imageBuffer: Buffer,
    timeoutMs: number = env.OCR_TIMEOUT_MS,
  ): Promise<OcrProviderOutcome> {
    let worker: Awaited<ReturnType<typeof createWorker>> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      worker = await createWorker("eng");

      const recognizePromise = worker.recognize(imageBuffer);
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`OCR timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      });

      const result = await Promise.race([recognizePromise, timeoutPromise]);
      const rawText = result.data.text?.trim() ?? "";
      const confidence =
        typeof result.data.confidence === "number"
          ? Math.max(0, Math.min(100, Math.round(result.data.confidence)))
          : undefined;

      if (rawText.length === 0) {
        return {
          extractedText: "",
          meta: {
            status: "empty",
            textPreview: "",
            charCount: 0,
            ...(confidence !== undefined ? { confidence } : {}),
            reason: "No readable text was detected in the screenshot.",
          },
        };
      }

      if (confidence !== undefined && confidence < LOW_CONFIDENCE_THRESHOLD) {
        return {
          extractedText: rawText,
          meta: {
            status: "low_confidence",
            textPreview: buildPreview(rawText),
            charCount: rawText.length,
            confidence,
            reason: `OCR confidence was low (${confidence}%); extracted text may contain recognition errors.`,
          },
        };
      }

      return {
        extractedText: rawText,
        meta: {
          status: "completed",
          textPreview: buildPreview(rawText),
          charCount: rawText.length,
          ...(confidence !== undefined ? { confidence } : {}),
        },
      };
    } catch (error) {
      const isTimeout =
        error instanceof Error && error.message.toLowerCase().includes("timed out");
      return {
        extractedText: "",
        meta: {
          status: isTimeout ? "timeout" : "error",
          textPreview: "",
          charCount: 0,
          reason: isTimeout
            ? "OCR extraction timed out before completion."
            : "OCR extraction failed on this image.",
        },
      };
    } finally {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      if (worker) {
        await worker.terminate().catch(() => undefined);
      }
    }
  }
}

export const tesseractOcrProvider = new TesseractOcrProvider();
