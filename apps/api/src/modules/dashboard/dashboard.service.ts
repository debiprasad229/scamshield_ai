import {
  DETECTION_RISK_LEVELS,
  PERSISTED_SCAN_TYPES,
  dashboardStatsSchema,
  type DashboardStats,
} from "@scamshield/shared";
import { isDatabaseConnected } from "../../db/connection.js";
import { ScanModel, type ScanDocument } from "../../db/models/scan.model.js";
import { AppError } from "../../utils/app-error.js";
import { mapScanDocument } from "../scans/scans.service.js";

interface FacetCountRow {
  _id: string;
  count: number;
}

interface AggregationFacetOutput {
  total: Array<{ count: number }>;
  byRisk: FacetCountRow[];
  byType: FacetCountRow[];
  recent: ScanDocument[];
}

export function buildEmptyDashboardStats(): DashboardStats {
  return {
    totalScans: 0,
    threatsDetected: 0,
    lowRiskScans: 0,
    mediumRiskScans: 0,
    highRiskScans: 0,
    criticalRiskScans: 0,
    scanTypeDistribution: PERSISTED_SCAN_TYPES.map((scanType) => ({
      scanType,
      count: 0,
    })),
    riskDistribution: DETECTION_RISK_LEVELS.map((riskLevel) => ({
      riskLevel,
      count: 0,
    })),
    recentActivity: [],
  };
}

export function computeDashboardStatsFromRows(params: {
  byRisk: readonly FacetCountRow[];
  byType: readonly FacetCountRow[];
  recent: readonly ScanDocument[];
}): DashboardStats {
  const riskCounts = new Map<string, number>();
  for (const row of params.byRisk) {
    riskCounts.set(row._id, row.count);
  }

  const typeCounts = new Map<string, number>();
  for (const row of params.byType) {
    typeCounts.set(row._id, row.count);
  }

  const lowRiskScans = riskCounts.get("LOW") ?? 0;
  const mediumRiskScans = riskCounts.get("MEDIUM") ?? 0;
  const highRiskScans = riskCounts.get("HIGH") ?? 0;
  const criticalRiskScans = riskCounts.get("CRITICAL") ?? 0;
  const totalScans = lowRiskScans + mediumRiskScans + highRiskScans + criticalRiskScans;
  const threatsDetected = mediumRiskScans + highRiskScans + criticalRiskScans;

  return dashboardStatsSchema.parse({
    totalScans,
    threatsDetected,
    lowRiskScans,
    mediumRiskScans,
    highRiskScans,
    criticalRiskScans,
    scanTypeDistribution: PERSISTED_SCAN_TYPES.map((scanType) => ({
      scanType,
      count: typeCounts.get(scanType) ?? 0,
    })),
    riskDistribution: DETECTION_RISK_LEVELS.map((riskLevel) => ({
      riskLevel,
      count: riskCounts.get(riskLevel) ?? 0,
    })),
    recentActivity: params.recent.map(mapScanDocument),
  });
}

export const dashboardService = {
  async getUserStats(userId: string): Promise<DashboardStats> {
    if (!isDatabaseConnected()) {
      throw new AppError({
        message: "Database service is currently unavailable.",
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
      });
    }

    const [facet] = await ScanModel.aggregate<AggregationFacetOutput>([
      { $match: { userId } },
      {
        $facet: {
          total: [{ $count: "count" }],
          byRisk: [{ $group: { _id: "$riskLevel", count: { $sum: 1 } } }],
          byType: [{ $group: { _id: "$scanType", count: { $sum: 1 } } }],
          recent: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
        },
      },
    ]).exec();

    if (!facet) {
      return buildEmptyDashboardStats();
    }

    return computeDashboardStatsFromRows({
      byRisk: facet.byRisk,
      byType: facet.byType,
      recent: facet.recent,
    });
  },
};
