import {
  emailAnalysisResultSchema,
  type DetectedIndicator,
  type DetectionEvidenceItem,
  type EmailAnalysisResult,
  type EmailAnalyzeRequest,
} from "@scamshield/shared";
import { EmailAiService, emailAiService } from "../../ai/services/email-ai.service.js";
import { ENGINE_VERSION, MAX_RISK_SCORE, resolveRiskBand } from "../config/thresholds.js";
import { processSubmittedEmail } from "../emails/email-processor.js";
import { evaluateEmailRules } from "../emails/email-rules.js";
import { buildDeduplicatedEvidence } from "../evidence/evidence-builder.js";
import { generateRecommendations } from "../recommendations/recommendation-engine.js";
import { calculateRiskScore } from "../scoring/score-calculator.js";
import {
  computeAiDerivedScore,
  mergeGeminiIndicatorsAndEvidence,
  mergeRecommendations,
} from "./hybrid-utils.js";

export async function analyzeEmailHybrid(
  input: EmailAnalyzeRequest,
  aiService: EmailAiService = emailAiService,
): Promise<EmailAnalysisResult> {
  const processed = processSubmittedEmail(input);
  const rawMatches = evaluateEmailRules(processed, input.subject, input.body);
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

  const emailMeta = {
    senderEmail: processed.senderEmail,
    senderDomain: processed.senderDomain,
    ...(processed.displayName ? { displayName: processed.displayName } : {}),
    ...(processed.replyTo ? { replyTo: processed.replyTo } : {}),
    hasSenderReplyToMismatch: processed.hasSenderReplyToMismatch,
    extractedUrlCount: processed.extractedUrls.length,
    authSummary: processed.authSummary,
  };

  const baseRecommendations = generateRecommendations(baseIndicators);
  const aiOutcome = await aiService.analyzeEmail({ input, processed });

  if (!aiOutcome.ok) {
    const band = resolveRiskBand(scoreResult.riskScore);
    const summary =
      baseIndicators.length === 0
        ? "No deterministic email scam indicators were detected. Continue verifying unexpected requests independently."
        : `Detected ${baseIndicators.length} email risk indicator${baseIndicators.length === 1 ? "" : "s"} yielding a ${band.riskLevel} heuristic risk score of ${scoreResult.riskScore}/100.`;

    return emailAnalysisResultSchema.parse({
      scanType: "email",
      riskScore: scoreResult.riskScore,
      riskLevel: band.riskLevel,
      classification: band.classification,
      summary,
      detectedIndicators: baseIndicators,
      matchedRules: [...matchedRules],
      evidence: baseEvidence,
      explanation: `${scoreResult.explanation} ${processed.authSummary.summary} Fallback notice: Gemini AI email analysis was unavailable (${aiOutcome.reason}).`,
      recommendations: baseRecommendations,
      analyzedAt: new Date().toISOString(),
      engineVersion: ENGINE_VERSION,
      analysisMode: "deterministic_fallback",
      aiStatus: aiOutcome.status,
      fallbackUsed: true,
      fallbackReason: aiOutcome.reason,
      emailMeta,
    });
  }

  const aiData = aiOutcome.data;
  const { mergedIndicators, mergedEvidence, newAiIndicatorCount } =
    mergeGeminiIndicatorsAndEvidence({
      baselineIndicators: baseIndicators,
      baselineEvidence: baseEvidence,
      aiData,
    });

  const aiDerivedScore = computeAiDerivedScore(aiData, newAiIndicatorCount);
  const detScore = scoreResult.riskScore;
  const rawHybridScore =
    detScore >= 60
      ? Math.max(detScore, Math.round(0.65 * detScore + 0.35 * aiDerivedScore))
      : Math.round(0.45 * detScore + 0.55 * aiDerivedScore);

  const finalScore = Math.max(0, Math.min(MAX_RISK_SCORE, rawHybridScore));
  const band = resolveRiskBand(finalScore);

  const finalMatchedRules = Array.from(
    new Set([
      ...matchedRules,
      ...mergedIndicators.filter((i) => i.source === "gemini").map((i) => i.ruleId),
    ]),
  );

  const hybridExplanation = [
    `Hybrid email heuristic score is ${finalScore}/100 (${band.riskLevel}):`,
    `combined deterministic baseline (${detScore}/100) with Gemini AI contextual score (${aiDerivedScore}/100, ${aiData.classification} at ${Math.round(aiData.confidence * 100)}% confidence).`,
    processed.authSummary.summary,
    detScore >= 60 ? "Strong deterministic evidence guardrail applied." : "",
    "Note: Heuristic scores are not calibrated fraud probabilities.",
  ]
    .filter(Boolean)
    .join(" ");

  return emailAnalysisResultSchema.parse({
    scanType: "email",
    riskScore: finalScore,
    riskLevel: band.riskLevel,
    classification: band.classification,
    summary: aiData.summary,
    detectedIndicators: mergedIndicators,
    matchedRules: finalMatchedRules,
    evidence: mergedEvidence,
    explanation: hybridExplanation,
    recommendations: mergeRecommendations(baseRecommendations, aiData.recommendations),
    analyzedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
    analysisMode: "hybrid",
    aiStatus: "completed",
    fallbackUsed: false,
    aiSummary: aiData.summary,
    aiReasoning: aiData.reasoning,
    emailMeta,
  });
}
