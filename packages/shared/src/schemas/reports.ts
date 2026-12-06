import { z } from "zod";
import { paginationMetaSchema } from "./persistence.js";

export const REPORT_CATEGORIES = [
  "phishing",
  "payment_fraud",
  "job_fraud",
  "impersonation",
  "investment_fraud",
  "otp_scam",
  "fake_website",
  "other",
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_STATUSES = ["submitted", "under_review"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_CHANNELS = [
  "sms",
  "email",
  "website",
  "messaging_app",
  "phone_call",
  "social_media",
  "other",
] as const;

export type ReportChannel = (typeof REPORT_CHANNELS)[number];

function isValidHttpOrHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.trim().length > 0
    );
  } catch {
    return false;
  }
}

const optionalSuspiciousUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z
    .string()
    .trim()
    .max(500, "Suspicious URL must be 500 characters or fewer.")
    .refine(isValidHttpOrHttpsUrl, {
      message: "Suspicious URL must be a valid HTTP or HTTPS URL.",
    })
    .optional(),
);

export const createScamReportRequestSchema = z
  .object({
    category: z.enum(REPORT_CATEGORIES),
    title: z
      .string()
      .trim()
      .min(3, "Report title must be at least 3 characters.")
      .max(120, "Report title must be 120 characters or fewer."),
    description: z
      .string()
      .trim()
      .min(10, "Incident description must be at least 10 characters.")
      .max(2000, "Incident description must be 2000 characters or fewer."),
    suspiciousUrl: optionalSuspiciousUrlSchema,
    channel: z.enum(REPORT_CHANNELS).optional(),
    encounteredAt: z.string().datetime().optional(),
  })
  .strict();

export type CreateScamReportRequest = z.infer<typeof createScamReportRequestSchema>;

export const scamReportRecordSchema = z
  .object({
    id: z.string().min(1),
    referenceId: z.string().min(1),
    userId: z.string().min(1),
    category: z.enum(REPORT_CATEGORIES),
    title: z.string().min(1),
    description: z.string().min(1),
    suspiciousUrl: z.string().optional(),
    channel: z.enum(REPORT_CHANNELS).optional(),
    encounteredAt: z.string().datetime().optional(),
    status: z.enum(REPORT_STATUSES),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export type ScamReportRecord = z.infer<typeof scamReportRecordSchema>;

export const scamReportListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    category: z.enum(REPORT_CATEGORIES).optional(),
    status: z.enum(REPORT_STATUSES).optional(),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export type ScamReportListQuery = z.infer<typeof scamReportListQuerySchema>;

export const scamReportListResponseSchema = z
  .object({
    items: z.array(scamReportRecordSchema),
    pagination: paginationMetaSchema,
  })
  .strict();

export type ScamReportListResponse = z.infer<typeof scamReportListResponseSchema>;
