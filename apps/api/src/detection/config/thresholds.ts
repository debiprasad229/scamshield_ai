import type {
  DetectionClassification,
  DetectionRiskLevel,
  DetectionSeverity,
} from "@scamshield/shared";

export const ENGINE_VERSION = "1.0.0" as const;

export const MAX_RISK_SCORE = 100 as const;

export interface RiskThresholdBand {
  readonly min: number;
  readonly max: number;
  readonly riskLevel: DetectionRiskLevel;
  readonly classification: DetectionClassification;
}

export const RISK_THRESHOLD_BANDS: readonly RiskThresholdBand[] = [
  { min: 0, max: 29, riskLevel: "LOW", classification: "LIKELY_SAFE" },
  { min: 30, max: 59, riskLevel: "MEDIUM", classification: "SUSPICIOUS" },
  { min: 60, max: 79, riskLevel: "HIGH", classification: "HIGH_RISK_SCAM" },
  { min: 80, max: 100, riskLevel: "CRITICAL", classification: "CRITICAL_THREAT" },
] as const;

export const SEVERITY_MULTIPLIERS: Record<DetectionSeverity, number> = {
  low: 0.75,
  medium: 1.0,
  high: 1.2,
  critical: 1.35,
} as const;

/**
 * Bounded synergy bonus when multiple distinct scam categories appear together,
 * reflecting that combined pressure + credential/financial/link signals carry
 * higher heuristic risk than an isolated phrase.
 */
export function getCategorySynergyBonus(distinctCategories: number, hasElevatedSignal: boolean): number {
  if (!hasElevatedSignal) {
    return 0;
  }
  if (distinctCategories >= 4) {
    return 18;
  }
  if (distinctCategories === 3) {
    return 12;
  }
  if (distinctCategories === 2) {
    return 6;
  }
  return 0;
}

export function resolveRiskBand(score: number): RiskThresholdBand {
  const clamped = Math.max(0, Math.min(MAX_RISK_SCORE, Math.round(score)));
  const band = RISK_THRESHOLD_BANDS.find((b) => clamped >= b.min && clamped <= b.max);
  return band ?? RISK_THRESHOLD_BANDS[0]!;
}
