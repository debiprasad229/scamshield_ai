import type { RiskLevel, ScanChannel } from "@scamshield/shared";
import { MOCK_SCAN_RECORDS } from "./scans";

export interface DashboardSummaryMetrics {
  readonly totalScans: number;
  readonly threatsDetected: number;
  readonly safeItems: number;
  readonly highRiskDetections: number;
}

export interface RiskDistributionPoint {
  readonly level: RiskLevel;
  readonly label: string;
  readonly count: number;
  readonly color: string;
}

export interface ScanTypeDistributionPoint {
  readonly channel: ScanChannel;
  readonly label: string;
  readonly count: number;
}

const RISK_META: Record<RiskLevel, { label: string; color: string }> = {
  safe: { label: "Safe", color: "#10b981" },
  low: { label: "Low", color: "#3b82f6" },
  medium: { label: "Medium", color: "#f59e0b" },
  high: { label: "High", color: "#fb923c" },
  critical: { label: "Critical", color: "#ef4444" },
};

const CHANNEL_LABELS: Record<ScanChannel, string> = {
  message: "Messages",
  url: "URLs",
  email: "Emails",
  screenshot: "Screenshots",
};

/**
 * Derived directly from MOCK_SCAN_RECORDS so dashboard KPIs and charts
 * stay internally consistent without hardcoding mismatched counts.
 */
export const MOCK_DASHBOARD_METRICS: DashboardSummaryMetrics = {
  totalScans: MOCK_SCAN_RECORDS.length,
  threatsDetected: MOCK_SCAN_RECORDS.filter(
    (item) =>
      item.riskLevel === "medium" ||
      item.riskLevel === "high" ||
      item.riskLevel === "critical",
  ).length,
  safeItems: MOCK_SCAN_RECORDS.filter(
    (item) => item.riskLevel === "safe" || item.riskLevel === "low",
  ).length,
  highRiskDetections: MOCK_SCAN_RECORDS.filter(
    (item) => item.riskLevel === "high" || item.riskLevel === "critical",
  ).length,
};

export const MOCK_RISK_DISTRIBUTION: readonly RiskDistributionPoint[] = (
  ["safe", "low", "medium", "high", "critical"] as const
).map((level) => ({
  level,
  label: RISK_META[level].label,
  count: MOCK_SCAN_RECORDS.filter((item) => item.riskLevel === level).length,
  color: RISK_META[level].color,
}));

export const MOCK_SCAN_TYPE_DISTRIBUTION: readonly ScanTypeDistributionPoint[] = (
  ["message", "url", "email", "screenshot"] as const
).map((channel) => ({
  channel,
  label: CHANNEL_LABELS[channel],
  count: MOCK_SCAN_RECORDS.filter((item) => item.channel === channel).length,
}));

export const MOCK_RECENT_ACTIVITY = MOCK_SCAN_RECORDS.slice(0, 5);
