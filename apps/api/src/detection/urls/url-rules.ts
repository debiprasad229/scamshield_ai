import type { DetectionRuleDefinition, RawRuleMatch } from "../types/index.js";
import type { ProcessedUrl } from "./url-processor.js";

const URL_RULES: Record<string, DetectionRuleDefinition> = {
  "URL-001": {
    id: "URL-001",
    title: "URL Shortener Service",
    category: "link_indicator",
    severity: "medium",
    weight: 16,
    description: "Uses a URL shortener that conceals the final destination domain.",
    explanationTemplate: "URL uses a shortening service that masks the true destination host.",
    patterns: [],
  },
  "URL-002": {
    id: "URL-002",
    title: "Raw IP-Address Host",
    category: "link_indicator",
    severity: "high",
    weight: 26,
    description: "Uses a numeric IP address instead of a registered domain name.",
    explanationTemplate: "URL connects directly to an IP address rather than a standard domain.",
    patterns: [],
  },
  "URL-003": {
    id: "URL-003",
    title: "Punycode / IDN Domain Indicator",
    category: "link_indicator",
    severity: "high",
    weight: 24,
    description: "Hostname contains punycode (xn--) encoding often used in homograph attacks.",
    explanationTemplate: "URL hostname contains punycode labels that can mimic Latin characters.",
    patterns: [],
  },
  "URL-004": {
    id: "URL-004",
    title: "Lookalike Brand Domain",
    category: "impersonation",
    severity: "critical",
    weight: 32,
    description: "Hostname embeds a protected brand name outside its official domains.",
    explanationTemplate: "Hostname references a well-known brand on an unofficial domain.",
    patterns: [],
  },
  "URL-005": {
    id: "URL-005",
    title: "Excessive Subdomain Structure",
    category: "link_indicator",
    severity: "medium",
    weight: 14,
    description: "Contains deeply nested subdomains frequently used to obscure the root domain.",
    explanationTemplate: "URL has multiple nested subdomains that can disguise the true root domain.",
    patterns: [],
  },
  "URL-006": {
    id: "URL-006",
    title: "Suspicious Authentication or Credential Path",
    category: "credential_theft",
    severity: "medium",
    weight: 12,
    description: "URL path targets login, verification, password reset, or wallet flows.",
    explanationTemplate: "URL path contains authentication or account-verification keywords.",
    patterns: [],
  },
  "URL-007": {
    id: "URL-007",
    title: "Suspicious Verification or Redirect Parameters",
    category: "link_indicator",
    severity: "medium",
    weight: 12,
    description: "Query string contains token, session, OTP, or redirect parameters.",
    explanationTemplate: "URL query parameters include verification, token, or redirect keys.",
    patterns: [],
  },
  "URL-008": {
    id: "URL-008",
    title: "Misleading URL Structure",
    category: "impersonation",
    severity: "high",
    weight: 22,
    description: "URL uses embedded userinfo (@) or deceptive security/alert hostname prefixes.",
    explanationTemplate: "URL structure uses misleading userinfo credentials or security-alert host prefixes.",
    patterns: [],
  },
  "URL-009": {
    id: "URL-009",
    title: "High-Risk Domain & Credential Path Combination",
    category: "credential_theft",
    severity: "critical",
    weight: 26,
    description: "Combines an anomalous domain (lookalike, IP, punycode, or deep subdomain) with credential/auth paths.",
    explanationTemplate: "Combines a suspicious domain indicator with a credential or verification path.",
    patterns: [],
  },
};

/**
 * Evaluates deterministic URL rules against a safely processed URL.
 * Returns RawRuleMatch items compatible with Phase 3's evidence-builder and score-calculator.
 */
export function evaluateUrlRules(processed: ProcessedUrl): RawRuleMatch[] {
  const matches: RawRuleMatch[] = [];
  const { info } = processed;

  if (info.isShortener) {
    matches.push({
      rule: URL_RULES["URL-001"]!,
      confidence: 0.9,
      evidenceText: info.hostname,
      context: `Shortener hostname '${info.hostname}'`,
    });
  }

  if (info.isIpHost) {
    matches.push({
      rule: URL_RULES["URL-002"]!,
      confidence: 0.92,
      evidenceText: info.hostname,
      context: `Raw IP host '${info.hostname}'`,
    });
  }

  if (info.isPunycode) {
    matches.push({
      rule: URL_RULES["URL-003"]!,
      confidence: 0.88,
      evidenceText: info.hostname,
      context: `Punycode label detected in '${info.hostname}'`,
    });
  }

  if (info.lookalikeTarget) {
    matches.push({
      rule: URL_RULES["URL-004"]!,
      confidence: 0.92,
      evidenceText: info.hostname,
      context: `Hostname '${info.hostname}' embeds brand '${info.lookalikeTarget}' outside official domains`,
    });
  }

  if (info.subdomainCount >= 3) {
    matches.push({
      rule: URL_RULES["URL-005"]!,
      confidence: 0.82,
      evidenceText: info.hostname,
      context: `Detected ${info.subdomainCount} subdomain levels in '${info.hostname}'`,
    });
  }

  if (info.suspiciousPathKeywords.length > 0) {
    matches.push({
      rule: URL_RULES["URL-006"]!,
      confidence: 0.72,
      evidenceText: info.pathname,
      context: `Path contains keywords: ${info.suspiciousPathKeywords.join(", ")}`,
    });
  }

  if (info.suspiciousQueryKeys.length > 0) {
    matches.push({
      rule: URL_RULES["URL-007"]!,
      confidence: 0.72,
      evidenceText: `?${info.suspiciousQueryKeys.join("&")}=***`,
      context: `Query includes sensitive/redirect parameter keys: ${info.suspiciousQueryKeys.join(", ")}`,
    });
  }

  if (processed.hasEmbeddedCredentials || processed.hasSuspiciousSecurityHostTerms) {
    matches.push({
      rule: URL_RULES["URL-008"]!,
      confidence: 0.88,
      evidenceText: info.redactedUrl,
      context: processed.hasEmbeddedCredentials
        ? "URL contains embedded userinfo (@) before hostname"
        : `Hostname '${info.hostname}' combines security/verify keywords with suspicious host structure`,
    });
  }

  const hasAnomalousDomain =
    info.isIpHost ||
    info.isPunycode ||
    Boolean(info.lookalikeTarget) ||
    info.subdomainCount >= 3 ||
    processed.hasEmbeddedCredentials;

  const hasCredentialOrVerifySignal =
    info.suspiciousPathKeywords.length > 0 || info.suspiciousQueryKeys.length > 0;

  if (hasAnomalousDomain && hasCredentialOrVerifySignal) {
    matches.push({
      rule: URL_RULES["URL-009"]!,
      confidence: 0.92,
      evidenceText: `${info.hostname}${info.pathname}`,
      context: "Anomalous domain combined with authentication/verification path or parameters",
    });
  }

  return matches;
}
