import { z } from "zod";
import { detectionResultSchema } from "./detection.js";

export const EMAIL_AUTH_STATUS_VALUES = [
  "pass",
  "fail",
  "softfail",
  "none",
  "missing",
] as const;

export type EmailAuthStatus = (typeof EMAIL_AUTH_STATUS_VALUES)[number];

export const emailAnalyzeRequestSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, "Email subject is required.")
    .max(300, "Subject cannot exceed 300 characters."),
  senderEmail: z
    .string()
    .trim()
    .email("Enter a valid sender email address.")
    .max(254, "Sender email cannot exceed 254 characters."),
  displayName: z
    .string()
    .trim()
    .max(150, "Display name cannot exceed 150 characters.")
    .optional(),
  replyTo: z
    .string()
    .trim()
    .email("Enter a valid Reply-To email address.")
    .max(254, "Reply-To email cannot exceed 254 characters.")
    .optional(),
  body: z
    .string()
    .trim()
    .min(1, "Email body is required.")
    .max(15000, "Email body cannot exceed 15,000 characters."),
  rawHeaders: z
    .string()
    .trim()
    .max(15000, "Raw headers cannot exceed 15,000 characters.")
    .optional(),
});

export type EmailAnalyzeRequest = z.infer<typeof emailAnalyzeRequestSchema>;

export const emailAuthSummarySchema = z.object({
  spf: z.enum(EMAIL_AUTH_STATUS_VALUES),
  dkim: z.enum(EMAIL_AUTH_STATUS_VALUES),
  dmarc: z.enum(EMAIL_AUTH_STATUS_VALUES),
  summary: z.string().min(1),
});

export type EmailAuthSummary = z.infer<typeof emailAuthSummarySchema>;

export const emailMetaSchema = z.object({
  senderEmail: z.string().min(1),
  senderDomain: z.string().min(1),
  displayName: z.string().optional(),
  replyTo: z.string().optional(),
  hasSenderReplyToMismatch: z.boolean(),
  extractedUrlCount: z.number().int().min(0),
  authSummary: emailAuthSummarySchema,
});

export type EmailMeta = z.infer<typeof emailMetaSchema>;

export const emailAnalysisResultSchema = detectionResultSchema.extend({
  emailMeta: emailMetaSchema,
});

export type EmailAnalysisResult = z.infer<typeof emailAnalysisResultSchema>;
