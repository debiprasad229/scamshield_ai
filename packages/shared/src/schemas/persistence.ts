import { z } from "zod";
import {
  AI_STATUS_VALUES,
  ANALYSIS_MODES,
  DETECTION_CLASSIFICATIONS,
  DETECTION_RISK_LEVELS,
  detectedIndicatorSchema,
} from "./detection.js";

export const PERSISTED_SCAN_TYPES = ["message", "url", "email", "image"] as const;
export type PersistedScanType = (typeof PERSISTED_SCAN_TYPES)[number];

export const persistedScanRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  scanType: z.enum(PERSISTED_SCAN_TYPES),
  riskScore: z.number().int().min(0).max(100),
  riskLevel: z.enum(DETECTION_RISK_LEVELS),
  classification: z.enum(DETECTION_CLASSIFICATIONS),
  summary: z.string().min(1),
  detectedIndicators: z.array(detectedIndicatorSchema),
  explanation: z.string().min(1),
  recommendations: z.array(z.string().min(1)),
  analysisMode: z.enum(ANALYSIS_MODES),
  aiStatus: z.enum(AI_STATUS_VALUES),
  fallbackUsed: z.boolean(),
  createdAt: z.string().datetime(),
});

export type PersistedScanRecord = z.infer<typeof persistedScanRecordSchema>;

export const scanHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  scanType: z.enum(PERSISTED_SCAN_TYPES).optional(),
  riskLevel: z.enum(DETECTION_RISK_LEVELS).optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type ScanHistoryQuery = z.infer<typeof scanHistoryQuerySchema>;

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export const scanHistoryResponseSchema = z.object({
  items: z.array(persistedScanRecordSchema),
  pagination: paginationMetaSchema,
});

export type ScanHistoryResponse = z.infer<typeof scanHistoryResponseSchema>;

export const dashboardStatsSchema = z.object({
  totalScans: z.number().int().min(0),
  threatsDetected: z.number().int().min(0),
  lowRiskScans: z.number().int().min(0),
  mediumRiskScans: z.number().int().min(0),
  highRiskScans: z.number().int().min(0),
  criticalRiskScans: z.number().int().min(0),
  scanTypeDistribution: z.array(
    z.object({
      scanType: z.enum(PERSISTED_SCAN_TYPES),
      count: z.number().int().min(0),
    }),
  ),
  riskDistribution: z.array(
    z.object({
      riskLevel: z.enum(DETECTION_RISK_LEVELS),
      count: z.number().int().min(0),
    }),
  ),
  recentActivity: z.array(persistedScanRecordSchema),
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

export const userProfileSchema = z.object({
  id: z.string().min(1),
  firebaseUid: z.string().min(1),
  email: z.string().min(1),
  displayName: z.string().optional(),
  photoURL: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  lastLoginAt: z.string().datetime(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;
