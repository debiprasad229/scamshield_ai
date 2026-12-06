import type { DetectionEvidenceItem } from "@scamshield/shared";
import type { RawRuleMatch } from "../types/index.js";

export interface DeduplicatedMatchesResult {
  readonly uniqueMatches: readonly RawRuleMatch[];
  readonly evidence: readonly DetectionEvidenceItem[];
  readonly matchedRules: readonly string[];
  readonly duplicateMatchesCollapsed: number;
}

/**
 * Collapses duplicate matches for the same ruleId (retaining the highest-confidence
 * evidence) so repeated phrases or duplicate URLs are never double-counted.
 */
export function buildDeduplicatedEvidence(
  rawMatches: readonly RawRuleMatch[],
): DeduplicatedMatchesResult {
  const bestByRule = new Map<string, RawRuleMatch>();
  let duplicateMatchesCollapsed = 0;

  for (const match of rawMatches) {
    const existing = bestByRule.get(match.rule.id);
    if (!existing) {
      bestByRule.set(match.rule.id, match);
      continue;
    }

    duplicateMatchesCollapsed += 1;
    if (match.confidence > existing.confidence) {
      bestByRule.set(match.rule.id, match);
    }
  }

  const uniqueMatches = Array.from(bestByRule.values());
  const evidence: DetectionEvidenceItem[] = uniqueMatches.map((match, index) => ({
    id: `EVD-${String(index + 1).padStart(2, "0")}`,
    ruleId: match.rule.id,
    category: match.rule.category,
    snippet: match.evidenceText,
    context: match.context,
    source: "deterministic",
  }));

  const matchedRules = uniqueMatches.map((match) => match.rule.id);

  return {
    uniqueMatches,
    evidence,
    matchedRules,
    duplicateMatchesCollapsed,
  };
}
