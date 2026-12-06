import {
  MAX_RISK_SCORE,
  SEVERITY_MULTIPLIERS,
  getCategorySynergyBonus,
  resolveRiskBand,
} from "../config/thresholds.js";
import type { RawRuleMatch, ScoreCalculationResult } from "../types/index.js";

/**
 * Calculates a transparent 0-100 heuristic risk score from deduplicated rule matches.
 * Note: This is a deterministic heuristic score, not a statistical fraud probability.
 */
export function calculateRiskScore(
  uniqueMatches: readonly RawRuleMatch[],
  duplicateMatchesCollapsed: number,
): ScoreCalculationResult {
  const indicatorContributions = new Map<string, number>();

  if (uniqueMatches.length === 0) {
    const band = resolveRiskBand(0);
    return {
      riskScore: 0,
      riskLevel: band.riskLevel,
      classification: band.classification,
      explanation:
        "Heuristic score is 0/100 (LOW): no scam indicator rules matched the normalized input.",
      indicatorContributions,
    };
  }

  let baseScore = 0;
  const distinctCategories = new Set<string>();
  let hasElevatedSignal = false;
  const breakdownParts: string[] = [];

  for (const match of uniqueMatches) {
    const multiplier = SEVERITY_MULTIPLIERS[match.rule.severity];
    const contribution = Math.round(match.rule.weight * multiplier * match.confidence);

    indicatorContributions.set(match.rule.id, contribution);
    baseScore += contribution;
    distinctCategories.add(match.rule.category);

    if (match.rule.severity !== "low") {
      hasElevatedSignal = true;
    }

    breakdownParts.push(`${match.rule.id} (+${contribution})`);
  }

  const synergyBonus = getCategorySynergyBonus(distinctCategories.size, hasElevatedSignal);
  const rawTotal = baseScore + synergyBonus;
  const riskScore = Math.max(0, Math.min(MAX_RISK_SCORE, rawTotal));
  const band = resolveRiskBand(riskScore);

  const synergyNote =
    synergyBonus > 0
      ? ` + multi-category synergy bonus (+${synergyBonus} across ${distinctCategories.size} categories)`
      : "";
  const dedupNote =
    duplicateMatchesCollapsed > 0
      ? ` (${duplicateMatchesCollapsed} duplicate match${duplicateMatchesCollapsed === 1 ? "" : "es"} collapsed)`
      : "";
  const clampNote = rawTotal > MAX_RISK_SCORE ? `, clamped to ${MAX_RISK_SCORE}` : "";

  const explanation = `Heuristic score is ${riskScore}/100 (${band.riskLevel}): summed ${breakdownParts.join(", ")}${synergyNote}${dedupNote}${clampNote}.`;

  return {
    riskScore,
    riskLevel: band.riskLevel,
    classification: band.classification,
    explanation,
    indicatorContributions,
  };
}
