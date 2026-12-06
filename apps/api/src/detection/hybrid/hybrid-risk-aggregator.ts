import {
  detectionResultSchema,
  type DetectedIndicator,
  type DetectionEvidenceItem,
  type DetectionResult,
} from "@scamshield/shared";
import { MessageAiService, messageAiService } from "../../ai/services/message-ai.service.js";
import { MAX_RISK_SCORE, resolveRiskBand } from "../config/thresholds.js";
import { analyzeText } from "../risk-engine.js";
import {
  computeAiDerivedScore,
  mergeGeminiIndicatorsAndEvidence,
  mergeRecommendations,
} from "./hybrid-utils.js";

export interface HybridMessageAnalysisInput {
  readonly text: string;
  readonly sender?: string;
  readonly timeoutMs?: number;
}

/**
 * Hybrid detection policy for messages:
 * 1. Always runs Phase 3 deterministic engine as baseline evidence.
 * 2. Runs Gemini contextual AI analysis independently.
 * 3. If AI is unavailable/invalid/timed out, returns deterministic fallback clearly labeled.
 * 4. If AI succeeds, preserves all deterministic indicators, merges non-duplicate AI indicators,
 *    and computes a bounded weighted score that never lets AI suppress strong deterministic evidence.
 */
export async function analyzeMessageHybrid(
  input: HybridMessageAnalysisInput,
  aiService: MessageAiService = messageAiService,
): Promise<DetectionResult> {
  const deterministic = analyzeText({ text: input.text, scanType: "message" });
  const aiOutcome = await aiService.analyzeMessage({
    text: input.text,
    ...(input.sender ? { sender: input.sender } : {}),
    ...(input.timeoutMs !== undefined ? { timeoutMs: input.timeoutMs } : {}),
  });

  if (!aiOutcome.ok) {
    return detectionResultSchema.parse({
      ...deterministic,
      analysisMode: "deterministic_fallback",
      aiStatus: aiOutcome.status,
      fallbackUsed: true,
      fallbackReason: aiOutcome.reason,
      explanation: `${deterministic.explanation} Fallback notice: Gemini AI analysis was not available (${aiOutcome.reason}), so only deterministic heuristic rules were applied.`,
    });
  }

  const aiData = aiOutcome.data;
  const deterministicIndicators: DetectedIndicator[] = deterministic.detectedIndicators.map(
    (ind) => ({
      ...ind,
      source: "deterministic",
    }),
  );

  const deterministicEvidence: DetectionEvidenceItem[] = deterministic.evidence.map((ev) => ({
    ...ev,
    source: "deterministic",
  }));

  const { mergedIndicators, mergedEvidence, newAiIndicatorCount } =
    mergeGeminiIndicatorsAndEvidence({
      baselineIndicators: deterministicIndicators,
      baselineEvidence: deterministicEvidence,
      aiData,
    });

  const aiDerivedScore = computeAiDerivedScore(aiData, newAiIndicatorCount);
  const detScore = deterministic.riskScore;

  // Guardrail: Gemini cannot override strong deterministic evidence (>= 60).
  const rawHybridScore =
    detScore >= 60
      ? Math.max(detScore, Math.round(0.65 * detScore + 0.35 * aiDerivedScore))
      : Math.round(0.45 * detScore + 0.55 * aiDerivedScore);

  const finalScore = Math.max(0, Math.min(MAX_RISK_SCORE, rawHybridScore));
  const band = resolveRiskBand(finalScore);

  const matchedRules = Array.from(
    new Set([
      ...deterministic.matchedRules,
      ...mergedIndicators.filter((i) => i.source === "gemini").map((i) => i.ruleId),
    ]),
  );

  const recommendations = mergeRecommendations(
    deterministic.recommendations,
    aiData.recommendations,
  );

  const hybridExplanation = [
    `Hybrid heuristic score is ${finalScore}/100 (${band.riskLevel}):`,
    `combined deterministic baseline (${detScore}/100) with Gemini AI contextual score (${aiDerivedScore}/100, classification ${aiData.classification} at ${Math.round(aiData.confidence * 100)}% confidence).`,
    detScore >= 60
      ? "Strong deterministic evidence guardrail applied (score cannot drop below deterministic baseline)."
      : "",
    "Note: This score is a heuristic risk indicator, not a calibrated fraud probability.",
  ]
    .filter(Boolean)
    .join(" ");

  return detectionResultSchema.parse({
    scanType: "message",
    riskScore: finalScore,
    riskLevel: band.riskLevel,
    classification: band.classification,
    summary: aiData.summary,
    detectedIndicators: mergedIndicators,
    matchedRules,
    evidence: mergedEvidence,
    explanation: hybridExplanation,
    recommendations,
    analyzedAt: new Date().toISOString(),
    engineVersion: deterministic.engineVersion,
    analysisMode: "hybrid",
    aiStatus: "completed",
    fallbackUsed: false,
    aiSummary: aiData.summary,
    aiReasoning: aiData.reasoning,
  });
}
