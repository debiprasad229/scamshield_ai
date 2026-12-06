import {
  imageAnalysisResultSchema,
  type DetectedIndicator,
  type DetectionEvidenceItem,
  type ImageAnalysisResult,
} from "@scamshield/shared";
import { ImageAiService, imageAiService } from "../../ai/services/image-ai.service.js";
import { ENGINE_VERSION, MAX_RISK_SCORE, resolveRiskBand } from "../config/thresholds.js";
import { validateImageUpload } from "../images/image-validator.js";
import { tesseractOcrProvider, type OcrProvider } from "../images/ocr.provider.js";
import { analyzeText } from "../risk-engine.js";
import {
  computeAiDerivedScore,
  mergeGeminiIndicatorsAndEvidence,
  mergeRecommendations,
} from "./hybrid-utils.js";

export interface HybridImageAnalysisInput {
  readonly buffer: Buffer;
  readonly mimeType: string;
  readonly originalName: string;
}

const SCREENSHOT_BASELINE_RECOMMENDATION =
  "Remember that a screenshot never proves a financial transaction occurred—always verify balances directly inside your official bank or payment app.";

export async function analyzeImageHybrid(
  input: HybridImageAnalysisInput,
  deps: {
    ocrProvider?: OcrProvider;
    aiService?: ImageAiService;
  } = {},
): Promise<ImageAnalysisResult> {
  const validated = validateImageUpload(input);
  const ocrProvider = deps.ocrProvider ?? tesseractOcrProvider;
  const aiService = deps.aiService ?? imageAiService;

  const ocrOutcome = await ocrProvider.extractText(validated.buffer);
  const hasOcrText = ocrOutcome.extractedText.trim().length > 0;

  const detResult = hasOcrText
    ? analyzeText({ text: ocrOutcome.extractedText, scanType: "image" })
    : null;

  const baselineIndicators: DetectedIndicator[] = detResult
    ? detResult.detectedIndicators.map((ind) => ({
        ...ind,
        source: "deterministic",
      }))
    : [];

  const baselineEvidence: DetectionEvidenceItem[] = detResult
    ? detResult.evidence.map((ev) => ({
        ...ev,
        source: "deterministic",
      }))
    : [];

  if (hasOcrText) {
    baselineEvidence.unshift({
      id: "OCR-EVD-01",
      ruleId: "OCR-001",
      category: baselineIndicators[0]?.category ?? "impersonation",
      snippet: ocrOutcome.meta.textPreview,
      context: `OCR extracted ${ocrOutcome.meta.charCount} characters (status: ${ocrOutcome.meta.status}${ocrOutcome.meta.confidence !== undefined ? `, confidence: ${ocrOutcome.meta.confidence}%` : ""})`,
      source: "ocr",
    });
  }

  const aiOutcome = await aiService.analyzeImage({
    imageBase64: validated.buffer.toString("base64"),
    mimeType: validated.mimeType,
    ocrText: ocrOutcome.extractedText,
    ocrStatus: ocrOutcome.meta.status,
  });

  const detScore = detResult?.riskScore ?? 0;
  const matchedRules = detResult ? [...detResult.matchedRules] : [];
  const baseRecommendations = [
    ...(detResult?.recommendations ?? []),
    SCREENSHOT_BASELINE_RECOMMENDATION,
  ];

  const imageMeta = {
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
    originalName: validated.originalName,
    ocr: ocrOutcome.meta,
  };

  if (!aiOutcome.ok) {
    const band = resolveRiskBand(detScore);
    const ocrNote = ocrOutcome.meta.reason ? ` OCR status: ${ocrOutcome.meta.status} (${ocrOutcome.meta.reason}).` : ` OCR status: ${ocrOutcome.meta.status}.`;
    const summary =
      baselineIndicators.length === 0
        ? "No deterministic scam indicators were detected in OCR text. Visual AI analysis was unavailable; verify any payment or security claims directly in official apps."
        : `Detected ${baselineIndicators.length} risk indicator${baselineIndicators.length === 1 ? "" : "s"} from screenshot OCR text yielding a ${band.riskLevel} heuristic score of ${detScore}/100.`;

    return imageAnalysisResultSchema.parse({
      scanType: "image",
      riskScore: detScore,
      riskLevel: band.riskLevel,
      classification: band.classification,
      summary,
      detectedIndicators: baselineIndicators,
      matchedRules,
      evidence: baselineEvidence,
      explanation: `${detResult?.explanation ?? "Heuristic score is 0/100 (LOW): no OCR text rules matched."}${ocrNote} Fallback notice: Gemini Vision analysis was unavailable (${aiOutcome.reason}).`,
      recommendations: mergeRecommendations(baseRecommendations),
      analyzedAt: new Date().toISOString(),
      engineVersion: ENGINE_VERSION,
      analysisMode: "deterministic_fallback",
      aiStatus: aiOutcome.status,
      fallbackUsed: true,
      fallbackReason: aiOutcome.reason,
      imageMeta,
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
    detScore >= 60
      ? Math.max(detScore, Math.round(0.65 * detScore + 0.35 * aiDerivedScore))
      : hasOcrText
        ? Math.round(0.45 * detScore + 0.55 * aiDerivedScore)
        : aiDerivedScore;

  const finalScore = Math.max(0, Math.min(MAX_RISK_SCORE, rawHybridScore));
  const band = resolveRiskBand(finalScore);

  const finalMatchedRules = Array.from(
    new Set([
      ...matchedRules,
      ...mergedIndicators.filter((i) => i.source === "gemini").map((i) => i.ruleId),
    ]),
  );

  const hybridExplanation = [
    `Hybrid screenshot heuristic score is ${finalScore}/100 (${band.riskLevel}):`,
    `OCR status '${ocrOutcome.meta.status}' (deterministic baseline ${detScore}/100) combined with Gemini Vision contextual score (${aiDerivedScore}/100, ${aiData.classification} at ${Math.round(aiData.confidence * 100)}% confidence).`,
    detScore >= 60 ? "Strong deterministic OCR evidence guardrail applied." : "",
    "Note: Heuristic scores are not calibrated fraud probabilities.",
  ]
    .filter(Boolean)
    .join(" ");

  return imageAnalysisResultSchema.parse({
    scanType: "image",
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
    imageMeta,
  });
}
