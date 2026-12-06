import {
  urlAnalysisResultSchema,
  type DetectedIndicator,
  type DetectionEvidenceItem,
  type UrlAnalysisResult,
} from "@scamshield/shared";
import { UrlAiService, urlAiService } from "../../ai/services/url-ai.service.js";
import { ENGINE_VERSION, MAX_RISK_SCORE, resolveRiskBand } from "../config/thresholds.js";
import { buildDeduplicatedEvidence } from "../evidence/evidence-builder.js";
import { generateRecommendations } from "../recommendations/recommendation-engine.js";
import { calculateRiskScore } from "../scoring/score-calculator.js";
import {
  urlReputationProvider,
  type UrlReputationProvider,
} from "../urls/reputation.provider.js";
import { processSubmittedUrl } from "../urls/url-processor.js";
import { evaluateUrlRules } from "../urls/url-rules.js";
import {
  computeAiDerivedScore,
  mergeGeminiIndicatorsAndEvidence,
  mergeRecommendations,
} from "./hybrid-utils.js";

export interface HybridUrlAnalysisInput {
  readonly url: string;
  readonly sourceNote?: string;
  readonly timeoutMs?: number;
}

/**
 * Hybrid URL analysis combining:
 * 1. SSRF-validated static URL processing & deterministic URL rules
 * 2. Optional safe URL reputation lookup
 * 3. Gemini contextual URL analysis with deterministic fallback
 */
export async function analyzeUrlHybrid(
  input: HybridUrlAnalysisInput,
  deps: {
    aiService?: UrlAiService;
    reputationProvider?: UrlReputationProvider;
  } = {},
): Promise<UrlAnalysisResult> {
  const aiService = deps.aiService ?? urlAiService;
  const repProvider = deps.reputationProvider ?? urlReputationProvider;

  const processed = processSubmittedUrl(input.url);
  const rawMatches = evaluateUrlRules(processed);
  const { uniqueMatches, evidence: detEvidence, matchedRules, duplicateMatchesCollapsed } =
    buildDeduplicatedEvidence(rawMatches);

  const scoreResult = calculateRiskScore(uniqueMatches, duplicateMatchesCollapsed);
  const baseIndicators: DetectedIndicator[] = uniqueMatches.map((match) => ({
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

  const baseEvidence: DetectionEvidenceItem[] = detEvidence.map((ev) => ({
    ...ev,
    source: "deterministic",
  }));

  const [reputation, aiOutcome] = await Promise.all([
    repProvider.checkUrl(processed.info.redactedUrl),
    aiService.analyzeUrl({
      urlInfo: processed.info,
      ...(input.sourceNote ? { sourceNote: input.sourceNote } : {}),
      ...(input.timeoutMs !== undefined ? { timeoutMs: input.timeoutMs } : {}),
    }),
  ]);

  let baselineScore = scoreResult.riskScore;
  const baselineIndicators = [...baseIndicators];
  const baselineEvidence = [...baseEvidence];
  const allMatchedRules = [...matchedRules];

  if (reputation.status === "flagged") {
    const repContribution = 45;
    baselineScore = Math.min(MAX_RISK_SCORE, Math.max(baselineScore + repContribution, 75));
    allMatchedRules.push("REP-001");
    baselineIndicators.push({
      ruleId: "REP-001",
      title: "URL Reputation Threat Match",
      category: "link_indicator",
      severity: "critical",
      confidence: 0.95,
      evidenceText: processed.info.hostname,
      explanation: reputation.summary,
      scoreContribution: repContribution,
      source: "reputation",
    });
    baselineEvidence.push({
      id: "REP-EVD-01",
      ruleId: "REP-001",
      category: "link_indicator",
      snippet: processed.info.redactedUrl,
      context: reputation.summary,
      source: "reputation",
    });
  }

  const baseRecommendations = generateRecommendations(baselineIndicators);
  const reputationRecs =
    reputation.status === "flagged"
      ? ["Avoid opening this URL—an external threat reputation feed flagged it."]
      : [];

  if (!aiOutcome.ok) {
    const band = resolveRiskBand(baselineScore);
    const summary =
      baselineIndicators.length === 0
        ? "No deterministic URL scam indicators were detected. Note: a low score or unavailable external check does not guarantee a website is safe."
        : `Detected ${baselineIndicators.length} URL risk indicator${baselineIndicators.length === 1 ? "" : "s"} yielding a ${band.riskLevel} heuristic risk score of ${baselineScore}/100.`;

    return urlAnalysisResultSchema.parse({
      scanType: "url",
      riskScore: baselineScore,
      riskLevel: band.riskLevel,
      classification: band.classification,
      summary,
      detectedIndicators: baselineIndicators,
      matchedRules: Array.from(new Set(allMatchedRules)),
      evidence: baselineEvidence,
      explanation: `${scoreResult.explanation} Reputation status: ${reputation.status}. Fallback notice: Gemini AI URL analysis was unavailable (${aiOutcome.reason}).`,
      recommendations: mergeRecommendations(baseRecommendations, reputationRecs),
      analyzedAt: new Date().toISOString(),
      engineVersion: ENGINE_VERSION,
      analysisMode: "deterministic_fallback",
      aiStatus: aiOutcome.status,
      fallbackUsed: true,
      fallbackReason: aiOutcome.reason,
      urlInfo: processed.info,
      reputation,
    });
  }

  const aiData = aiOutcome.data;
  const { mergedIndicators, mergedEvidence, newAiIndicatorCount } =
    mergeGeminiIndicatorsAndEvidence({
      baselineIndicators,
      baselineEvidence,
      aiData,
    });

  const aiDerivedScore = computeAiDerivedScore(aiData, newAiIndicatorCount);
  const rawHybridScore =
    baselineScore >= 60
      ? Math.max(baselineScore, Math.round(0.65 * baselineScore + 0.35 * aiDerivedScore))
      : Math.round(0.45 * baselineScore + 0.55 * aiDerivedScore);

  const finalScore = Math.max(0, Math.min(MAX_RISK_SCORE, rawHybridScore));
  const band = resolveRiskBand(finalScore);

  const finalMatchedRules = Array.from(
    new Set([
      ...allMatchedRules,
      ...mergedIndicators.filter((i) => i.source === "gemini").map((i) => i.ruleId),
    ]),
  );

  const hybridExplanation = [
    `Hybrid URL heuristic score is ${finalScore}/100 (${band.riskLevel}):`,
    `combined deterministic/reputation baseline (${baselineScore}/100) with Gemini AI contextual score (${aiDerivedScore}/100, ${aiData.classification} at ${Math.round(aiData.confidence * 100)}% confidence).`,
    `Reputation status: ${reputation.status}.`,
    baselineScore >= 60
      ? "Strong deterministic/reputation evidence guardrail applied."
      : "",
    "Note: Heuristic scores are not calibrated fraud probabilities, and a low score does not guarantee safety.",
  ]
    .filter(Boolean)
    .join(" ");

  return urlAnalysisResultSchema.parse({
    scanType: "url",
    riskScore: finalScore,
    riskLevel: band.riskLevel,
    classification: band.classification,
    summary: aiData.summary,
    detectedIndicators: mergedIndicators,
    matchedRules: finalMatchedRules,
    evidence: mergedEvidence,
    explanation: hybridExplanation,
    recommendations: mergeRecommendations(
      baseRecommendations,
      reputationRecs,
      aiData.recommendations,
    ),
    analyzedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
    analysisMode: "hybrid",
    aiStatus: "completed",
    fallbackUsed: false,
    aiSummary: aiData.summary,
    aiReasoning: aiData.reasoning,
    urlInfo: processed.info,
    reputation,
  });
}
