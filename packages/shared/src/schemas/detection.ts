import { z } from "zod";

export const DETECTION_CATEGORIES = [
  "urgency_pressure",
  "credential_theft",
  "impersonation",
  "financial_scam",
  "job_scam",
  "link_indicator",
] as const;

export type DetectionCategory = (typeof DETECTION_CATEGORIES)[number];

export const DETECTION_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type DetectionSeverity = (typeof DETECTION_SEVERITIES)[number];

export const DETECTION_RISK_LEVELS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type DetectionRiskLevel = (typeof DETECTION_RISK_LEVELS)[number];

export const DETECTION_CLASSIFICATIONS = [
  "LIKELY_SAFE",
  "SUSPICIOUS",
  "HIGH_RISK_SCAM",
  "CRITICAL_THREAT",
] as const;
export type DetectionClassification = (typeof DETECTION_CLASSIFICATIONS)[number];

export const DETECTION_SCAN_TYPES = ["text", "message", "url", "email", "image"] as const;
export type DetectionScanType = (typeof DETECTION_SCAN_TYPES)[number];

export const INDICATOR_SOURCES = ["deterministic", "gemini", "reputation", "ocr"] as const;
export type IndicatorSource = (typeof INDICATOR_SOURCES)[number];

export const ANALYSIS_MODES = ["hybrid", "deterministic_fallback"] as const;
export type AnalysisMode = (typeof ANALYSIS_MODES)[number];

export const AI_STATUS_VALUES = [
  "completed",
  "unavailable",
  "timeout",
  "rate_limited",
  "invalid_response",
  "error",
] as const;
export type AiAnalysisStatus = (typeof AI_STATUS_VALUES)[number];

export const detectedIndicatorSchema = z.object({
  ruleId: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(DETECTION_CATEGORIES),
  severity: z.enum(DETECTION_SEVERITIES),
  confidence: z.number().min(0).max(1),
  evidenceText: z.string().min(1),
  explanation: z.string().min(1),
  scoreContribution: z.number().min(0).max(100),
  source: z.enum(INDICATOR_SOURCES).default("deterministic"),
});

export type DetectedIndicator = z.infer<typeof detectedIndicatorSchema>;

export const detectionEvidenceItemSchema = z.object({
  id: z.string().min(1),
  ruleId: z.string().min(1),
  category: z.enum(DETECTION_CATEGORIES),
  snippet: z.string().min(1),
  context: z.string().min(1),
  source: z.enum(INDICATOR_SOURCES).default("deterministic"),
});

export type DetectionEvidenceItem = z.infer<typeof detectionEvidenceItemSchema>;

export const detectionResultSchema = z.object({
  scanType: z.enum(DETECTION_SCAN_TYPES),
  riskScore: z.number().int().min(0).max(100),
  riskLevel: z.enum(DETECTION_RISK_LEVELS),
  classification: z.enum(DETECTION_CLASSIFICATIONS),
  summary: z.string().min(1),
  detectedIndicators: z.array(detectedIndicatorSchema),
  matchedRules: z.array(z.string().min(1)),
  evidence: z.array(detectionEvidenceItemSchema),
  explanation: z.string().min(1),
  recommendations: z.array(z.string().min(1)),
  analyzedAt: z.string().datetime(),
  engineVersion: z.string().min(1),
  analysisMode: z.enum(ANALYSIS_MODES).default("deterministic_fallback"),
  aiStatus: z.enum(AI_STATUS_VALUES).default("unavailable"),
  fallbackUsed: z.boolean().default(true),
  fallbackReason: z.string().optional(),
  aiSummary: z.string().optional(),
  aiReasoning: z.string().optional(),
  scanId: z.string().optional(),
  persisted: z.boolean().optional(),
});

export type DetectionResult = z.infer<typeof detectionResultSchema>;

export const detectionAnalyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Input text is required for analysis.")
    .max(10000, "Input text must not exceed 10,000 characters."),
  scanType: z.enum(DETECTION_SCAN_TYPES).optional().default("text"),
});

export type DetectionAnalyzeRequest = z.infer<typeof detectionAnalyzeRequestSchema>;

export const messageAnalyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Message text is required for analysis.")
    .max(4000, "Message text must not exceed 4,000 characters."),
  sender: z
    .string()
    .trim()
    .max(120, "Sender handle must not exceed 120 characters.")
    .optional(),
});

export type MessageAnalyzeRequest = z.infer<typeof messageAnalyzeRequestSchema>;

export const geminiIndicatorOutputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  category: z.enum(DETECTION_CATEGORIES),
  severity: z.enum(DETECTION_SEVERITIES),
  confidence: z.number().min(0).max(1),
  evidenceText: z.string().trim().min(1).max(300),
  explanation: z.string().trim().min(1).max(400),
});

export const geminiEvidenceOutputSchema = z.object({
  category: z.enum(DETECTION_CATEGORIES),
  snippet: z.string().trim().min(1).max(300),
  context: z.string().trim().min(1).max(400),
});

export const geminiStructuredOutputSchema = z.object({
  classification: z.enum(DETECTION_CLASSIFICATIONS),
  confidence: z.number().min(0).max(1),
  summary: z.string().trim().min(1).max(1000),
  detectedIndicators: z.array(geminiIndicatorOutputSchema).max(10),
  evidence: z.array(geminiEvidenceOutputSchema).max(10),
  reasoning: z.string().trim().min(1).max(2000),
  recommendations: z.array(z.string().trim().min(1).max(400)).max(8),
});

export type GeminiStructuredOutput = z.infer<typeof geminiStructuredOutputSchema>;
