import { z } from "zod";

export const AWARENESS_CATEGORIES = [
  "phishing",
  "upi_payment_fraud",
  "job_scams",
  "investment_scams",
  "impersonation",
  "otp_scams",
  "fake_websites",
] as const;

export type AwarenessCategory = (typeof AWARENESS_CATEGORIES)[number];

export const AWARENESS_SEVERITIES = ["medium", "high", "critical"] as const;
export type AwarenessSeverity = (typeof AWARENESS_SEVERITIES)[number];

export const AWARENESS_SCANNER_PATHS = [
  "/scanner/message",
  "/scanner/url",
  "/scanner/email",
  "/scanner/screenshot",
] as const;

export type AwarenessScannerPath = (typeof AWARENESS_SCANNER_PATHS)[number];

export const awarenessGuideSchema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    category: z.enum(AWARENESS_CATEGORIES),
    categoryLabel: z.string().min(1),
    title: z.string().min(1),
    severity: z.enum(AWARENESS_SEVERITIES),
    threatOverview: z.string().min(1),
    warningSigns: z.array(z.string().min(1)).min(1),
    attackerTechniques: z.array(z.string().min(1)).min(1),
    preventionSteps: z.array(z.string().min(1)).min(1),
    recoverySteps: z.array(z.string().min(1)).min(1),
    relatedScannerPath: z.enum(AWARENESS_SCANNER_PATHS),
  })
  .strict();

export type AwarenessGuide = z.infer<typeof awarenessGuideSchema>;

export const awarenessGuideQuerySchema = z
  .object({
    category: z.enum(AWARENESS_CATEGORIES).optional(),
    q: z.string().trim().max(100).optional(),
  })
  .strict();

export type AwarenessGuideQuery = z.infer<typeof awarenessGuideQuerySchema>;

export const awarenessGuideListResponseSchema = z
  .object({
    guides: z.array(awarenessGuideSchema),
    total: z.number().int().min(0),
  })
  .strict();

export type AwarenessGuideListResponse = z.infer<typeof awarenessGuideListResponseSchema>;
