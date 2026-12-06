import type {
  DetectionCategory,
  DetectionClassification,
  DetectionEvidenceItem,
  DetectionRiskLevel,
  DetectionSeverity,
  DetectedIndicator,
} from "@scamshield/shared";

export interface ExtractedUrlInfo {
  readonly rawUrl: string;
  readonly normalizedUrl: string;
  readonly hostname: string;
  readonly isIpHost: boolean;
  readonly isShortener: boolean;
  readonly isPunycode: boolean;
  readonly lookalikeTarget?: string;
  readonly suspiciousPlacement: boolean;
}

export interface NormalizedTextInput {
  readonly raw: string;
  readonly normalized: string;
  readonly lowercased: string;
  readonly extractedUrls: readonly ExtractedUrlInfo[];
}

export interface DetectionRulePattern {
  readonly regex: RegExp;
  readonly confidence: number;
  readonly excludeIfMatches?: readonly RegExp[];
}

export interface DetectionRuleDefinition {
  readonly id: string;
  readonly title: string;
  readonly category: DetectionCategory;
  readonly severity: DetectionSeverity;
  readonly weight: number;
  readonly description: string;
  readonly explanationTemplate: string;
  readonly patterns: readonly DetectionRulePattern[];
}

export interface RawRuleMatch {
  readonly rule: DetectionRuleDefinition;
  readonly confidence: number;
  readonly evidenceText: string;
  readonly context: string;
}

export interface EvidenceBuildResult {
  readonly indicators: readonly DetectedIndicator[];
  readonly evidence: readonly DetectionEvidenceItem[];
  readonly matchedRules: readonly string[];
  readonly duplicateMatchesCollapsed: number;
}

export interface ScoreCalculationResult {
  readonly riskScore: number;
  readonly riskLevel: DetectionRiskLevel;
  readonly classification: DetectionClassification;
  readonly explanation: string;
  readonly indicatorContributions: ReadonlyMap<string, number>;
}
