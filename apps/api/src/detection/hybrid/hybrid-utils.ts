import type {
  DetectedIndicator,
  DetectionClassification,
  DetectionEvidenceItem,
  GeminiStructuredOutput,
} from "@scamshield/shared";
import { MAX_RISK_SCORE } from "../config/thresholds.js";

const CLASSIFICATION_ANCHOR_SCORE: Record<DetectionClassification, number> = {
  LIKELY_SAFE: 10,
  SUSPICIOUS: 45,
  HIGH_RISK_SCAM: 70,
  CRITICAL_THREAT: 90,
};

export function normalizeSnippetForComparison(snippet: string): string {
  return snippet.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function isDuplicateIndicator(
  candidate: { category: string; evidenceText: string },
  existing: readonly DetectedIndicator[],
): boolean {
  const candidateNorm = normalizeSnippetForComparison(candidate.evidenceText);
  return existing.some((item) => {
    if (item.category !== candidate.category) {
      return false;
    }
    const existingNorm = normalizeSnippetForComparison(item.evidenceText);
    if (!candidateNorm || !existingNorm) {
      return false;
    }
    return (
      existingNorm === candidateNorm ||
      existingNorm.includes(candidateNorm) ||
      candidateNorm.includes(existingNorm)
    );
  });
}

export function computeAiDerivedScore(
  ai: GeminiStructuredOutput,
  newAiIndicatorCount: number,
): number {
  const anchor = CLASSIFICATION_ANCHOR_SCORE[ai.classification];
  const confidenceAdjusted = anchor * ai.confidence;
  const indicatorBonus = Math.min(12, newAiIndicatorCount * 4);
  return Math.max(0, Math.min(MAX_RISK_SCORE, Math.round(confidenceAdjusted + indicatorBonus)));
}

export function mergeRecommendations(
  ...recommendationLists: readonly (readonly string[])[]
): string[] {
  const merged: string[] = [];
  const seen = new Set<string>();

  for (const list of recommendationLists) {
    for (const rec of list) {
      const normalized = rec.trim().toLowerCase();
      if (!normalized || seen.has(normalized)) {
        continue;
      }
      seen.add(normalized);
      merged.push(rec.trim());
    }
  }

  return merged;
}

export function mergeGeminiIndicatorsAndEvidence(params: {
  baselineIndicators: readonly DetectedIndicator[];
  baselineEvidence: readonly DetectionEvidenceItem[];
  aiData: GeminiStructuredOutput;
}): {
  mergedIndicators: DetectedIndicator[];
  mergedEvidence: DetectionEvidenceItem[];
  newAiIndicatorCount: number;
} {
  const mergedIndicators: DetectedIndicator[] = [...params.baselineIndicators];
  let newAiIndicatorCount = 0;

  for (const aiInd of params.aiData.detectedIndicators) {
    if (isDuplicateIndicator(aiInd, params.baselineIndicators)) {
      continue;
    }
    newAiIndicatorCount += 1;
    mergedIndicators.push({
      ruleId: `AI-${String(newAiIndicatorCount).padStart(2, "0")}`,
      title: aiInd.title,
      category: aiInd.category,
      severity: aiInd.severity,
      confidence: aiInd.confidence,
      evidenceText: aiInd.evidenceText,
      explanation: aiInd.explanation,
      scoreContribution: 0,
      source: "gemini",
    });
  }

  const mergedEvidence: DetectionEvidenceItem[] = [...params.baselineEvidence];
  let aiEvidenceIdx = 0;

  for (const aiEv of params.aiData.evidence) {
    const alreadyCovered = params.baselineEvidence.some(
      (ev) =>
        ev.category === aiEv.category &&
        normalizeSnippetForComparison(ev.snippet) === normalizeSnippetForComparison(aiEv.snippet),
    );
    if (alreadyCovered) {
      continue;
    }
    aiEvidenceIdx += 1;
    mergedEvidence.push({
      id: `AI-EVD-${String(aiEvidenceIdx).padStart(2, "0")}`,
      ruleId: `AI-${String(Math.min(Math.max(1, aiEvidenceIdx), Math.max(1, newAiIndicatorCount))).padStart(2, "0")}`,
      category: aiEv.category,
      snippet: aiEv.snippet,
      context: aiEv.context,
      source: "gemini",
    });
  }

  return {
    mergedIndicators,
    mergedEvidence,
    newAiIndicatorCount,
  };
}
