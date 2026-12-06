import { z } from "zod";
import { detectionResultSchema } from "./detection.js";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const OCR_STATUS_VALUES = [
  "completed",
  "empty",
  "low_confidence",
  "timeout",
  "error",
] as const;

export type OcrStatus = (typeof OCR_STATUS_VALUES)[number];

export const ocrExtractionResultSchema = z.object({
  status: z.enum(OCR_STATUS_VALUES),
  textPreview: z.string(),
  charCount: z.number().int().min(0),
  confidence: z.number().min(0).max(100).optional(),
  reason: z.string().optional(),
});

export type OcrExtractionResult = z.infer<typeof ocrExtractionResultSchema>;

export const imageMetaSchema = z.object({
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  sizeBytes: z.number().int().positive(),
  originalName: z.string().min(1),
  ocr: ocrExtractionResultSchema,
});

export type ImageMeta = z.infer<typeof imageMetaSchema>;

export const imageAnalysisResultSchema = detectionResultSchema.extend({
  imageMeta: imageMetaSchema,
});

export type ImageAnalysisResult = z.infer<typeof imageAnalysisResultSchema>;
