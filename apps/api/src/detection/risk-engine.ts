import {
  detectionResultSchema,
  type DetectedIndicator,
  type DetectionResult,
  type DetectionScanType,
} from "@scamshield/shared";
import { ENGINE_VERSION } from "./config/thresholds.js";
import { buildDeduplicatedEvidence } from "./evidence/evidence-builder.js";
import { normalizeTextInput } from "./extractors/text-normalizer.js";
import { generateRecommendations } from "./recommendations/recommendation-engine.js";
import { evaluateDetectionRules } from "./rules/rule-evaluator.js";
import { calculateRiskScore } from "./scoring/score-calculator.js";

export interface AnalyzeTextInput {
  readonly text: string;
  readonly scanType?: DetectionScanType;
}

function buildSummary(result: {
  riskLevel: DetectionResult["riskLevel"];
  riskScore: number;
  indicatorCount: number;
}): string {
  if (result.indicatorCount === 0) {
    return "No heuristic scam indicators detected (LOW risk, score 0/100).";
  }

  return `Detected ${result.indicatorCount} heuristic risk indicator${result.indicatorCount === 1 ? "" : "s"} yielding a ${result.riskLevel} risk score of ${result.riskScore}/100.`;
}

/**
 * Pure, Express-independent deterministic scam detection engine.
 */
export function analyzeText(input: AnalyzeTextInput): DetectionResult {
  const scanType: DetectionScanType = input.scanType ?? "text";
  const normalized = normalizeTextInput(input.text);
  const rawMatches = evaluateDetectionRules(normalized);
  const { uniqueMatches, evidence, matchedRules, duplicateMatchesCollapsed } =
    buildDeduplicatedEvidence(rawMatches);

  const scoreResult = calculateRiskScore(uniqueMatches, duplicateMatchesCollapsed);

  const detectedIndicators: DetectedIndicator[] = uniqueMatches.map((match) => ({
    ruleId: match.rule.id,
    title: match.rule.title,
    category: match.rule.category,
    severity: match.rule.severity,
    confidence: match.confidence,
    evidenceText: match.evidenceText,
    explanation: match.rule.explanationTemplate,
    scoreContribution: scoreResult.indicatorContributions.get(match.rule.id) ?? 0,
    source: "deterministic",
  }));

  const recommendations = generateRecommendations(detectedIndicators);
  const summary = buildSummary({
    riskLevel: scoreResult.riskLevel,
    riskScore: scoreResult.riskScore,
    indicatorCount: detectedIndicators.length,
  });

  const candidateResult: DetectionResult = {
    scanType,
    riskScore: scoreResult.riskScore,
    riskLevel: scoreResult.riskLevel,
    classification: scoreResult.classification,
    summary,
    detectedIndicators,
    matchedRules: [...matchedRules],
    evidence: [...evidence],
    explanation: scoreResult.explanation,
    recommendations,
    analyzedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
    analysisMode: "deterministic_fallback",
    aiStatus: "unavailable",
    fallbackUsed: true,
  };

  return detectionResultSchema.parse(candidateResult);
}
