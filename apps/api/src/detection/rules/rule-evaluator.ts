import type {
  DetectionRuleDefinition,
  NormalizedTextInput,
  RawRuleMatch,
} from "../types/index.js";
import { DETECTION_RULES } from "./rule-definitions.js";

const LINK_RULES: Record<string, DetectionRuleDefinition> = {
  "LNK-001": {
    id: "LNK-001",
    title: "Shortened URL Detected",
    category: "link_indicator",
    severity: "medium",
    weight: 14,
    description: "Contains a URL shortener that masks the final destination domain.",
    explanationTemplate: "Uses a URL shortener that obscures the true destination.",
    patterns: [],
  },
  "LNK-002": {
    id: "LNK-002",
    title: "IP-Address URL Detected",
    category: "link_indicator",
    severity: "high",
    weight: 24,
    description: "Links directly to a raw IPv4 address instead of a domain name.",
    explanationTemplate: "Links directly to a raw IP address rather than an established domain.",
    patterns: [],
  },
  "LNK-003": {
    id: "LNK-003",
    title: "Lookalike or Punycode Domain Indicator",
    category: "link_indicator",
    severity: "critical",
    weight: 28,
    description: "URL hostname contains a brand name on an unofficial domain or punycode label.",
    explanationTemplate: "URL hostname appears to mimic a known brand or uses punycode.",
    patterns: [],
  },
  "LNK-004": {
    id: "LNK-004",
    title: "Suspicious URL Placement in Lure Context",
    category: "link_indicator",
    severity: "medium",
    weight: 14,
    description: "URL is placed immediately after urgent click, verify, login, or payment prompts.",
    explanationTemplate: "URL is positioned directly after action/verification lure phrasing.",
    patterns: [],
  },
};

function buildSnippetContext(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 25);
  const end = Math.min(text.length, index + length + 25);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < text.length ? "..." : "";
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

function isExcludedByContext(text: string, exclusions?: readonly RegExp[]): boolean {
  if (!exclusions || exclusions.length === 0) {
    return false;
  }
  return exclusions.some((exclusion) => exclusion.test(text));
}

/**
 * Evaluates text rules and extracted URL indicators against normalized input.
 * Keeps rule detection strictly separate from risk score calculation.
 */
export function evaluateDetectionRules(
  input: NormalizedTextInput,
  rules: readonly DetectionRuleDefinition[] = DETECTION_RULES,
): RawRuleMatch[] {
  const matches: RawRuleMatch[] = [];

  for (const rule of rules) {
    for (const pattern of rule.patterns) {
      if (isExcludedByContext(input.normalized, pattern.excludeIfMatches)) {
        continue;
      }

      const flags = pattern.regex.flags.includes("g")
        ? pattern.regex.flags
        : `${pattern.regex.flags}g`;
      const globalRegex = new RegExp(pattern.regex.source, flags);

      for (const match of input.normalized.matchAll(globalRegex)) {
        const evidenceText = match[0].trim();
        const matchIndex = match.index ?? 0;
        matches.push({
          rule,
          confidence: pattern.confidence,
          evidenceText,
          context: buildSnippetContext(input.normalized, matchIndex, evidenceText.length),
        });
      }
    }
  }

  for (const urlInfo of input.extractedUrls) {
    if (urlInfo.isShortener) {
      const rule = LINK_RULES["LNK-001"]!;
      matches.push({
        rule,
        confidence: 0.85,
        evidenceText: urlInfo.rawUrl,
        context: `Shortened domain '${urlInfo.hostname}' in URL ${urlInfo.rawUrl}`,
      });
    }

    if (urlInfo.isIpHost) {
      const rule = LINK_RULES["LNK-002"]!;
      matches.push({
        rule,
        confidence: 0.92,
        evidenceText: urlInfo.rawUrl,
        context: `Raw IP host '${urlInfo.hostname}' in URL ${urlInfo.rawUrl}`,
      });
    }

    if (urlInfo.lookalikeTarget || urlInfo.isPunycode) {
      const rule = LINK_RULES["LNK-003"]!;
      const detail = urlInfo.lookalikeTarget
        ? `Hostname '${urlInfo.hostname}' embeds '${urlInfo.lookalikeTarget}' outside official domains`
        : `Hostname '${urlInfo.hostname}' uses punycode (xn--) encoding`;
      matches.push({
        rule,
        confidence: 0.92,
        evidenceText: urlInfo.rawUrl,
        context: detail,
      });
    }

    if (urlInfo.suspiciousPlacement) {
      const rule = LINK_RULES["LNK-004"]!;
      matches.push({
        rule,
        confidence: 0.78,
        evidenceText: urlInfo.rawUrl,
        context: `URL '${urlInfo.hostname}' follows action/verification lure text`,
      });
    }
  }

  return matches;
}
