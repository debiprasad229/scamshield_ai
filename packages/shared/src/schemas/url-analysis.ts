import { z } from "zod";
import { detectionResultSchema } from "./detection.js";

export const REPUTATION_STATUS_VALUES = [
  "clean",
  "flagged",
  "unavailable",
  "error",
  "timeout",
] as const;

export type ReputationStatus = (typeof REPUTATION_STATUS_VALUES)[number];

export const urlAnalyzeRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL is required for analysis.")
    .max(2048, "URL must not exceed 2,048 characters."),
  sourceNote: z
    .string()
    .trim()
    .max(200, "Source note must not exceed 200 characters.")
    .optional(),
});

export type UrlAnalyzeRequest = z.infer<typeof urlAnalyzeRequestSchema>;

export const urlComponentInfoSchema = z.object({
  protocol: z.enum(["http", "https"]),
  hostname: z.string().min(1),
  port: z.string().optional(),
  subdomainCount: z.number().int().min(0),
  pathname: z.string(),
  hasQueryParams: z.boolean(),
  redactedUrl: z.string().min(1),
  isIpHost: z.boolean(),
  isShortener: z.boolean(),
  isPunycode: z.boolean(),
  lookalikeTarget: z.string().optional(),
  suspiciousPathKeywords: z.array(z.string()),
  suspiciousQueryKeys: z.array(z.string()),
});

export type UrlComponentInfo = z.infer<typeof urlComponentInfoSchema>;

export const reputationCheckResultSchema = z.object({
  provider: z.string().min(1),
  status: z.enum(REPUTATION_STATUS_VALUES),
  summary: z.string().min(1),
  matchedThreatTypes: z.array(z.string()),
});

export type ReputationCheckResult = z.infer<typeof reputationCheckResultSchema>;

export const urlAnalysisResultSchema = detectionResultSchema.extend({
  urlInfo: urlComponentInfoSchema,
  reputation: reputationCheckResultSchema,
});

export type UrlAnalysisResult = z.infer<typeof urlAnalysisResultSchema>;
