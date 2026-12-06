import { normalizeTextInput } from "../extractors/text-normalizer.js";
import { evaluateDetectionRules } from "../rules/rule-evaluator.js";
import type { DetectionRuleDefinition, RawRuleMatch } from "../types/index.js";
import type { ProcessedEmail } from "./email-processor.js";

const EMAIL_RULES: Record<string, DetectionRuleDefinition> = {
  "EML-001": {
    id: "EML-001",
    title: "Sender and Reply-To Domain Mismatch",
    category: "impersonation",
    severity: "high",
    weight: 22,
    description: "Reply-To address uses a different domain from the visible sender domain.",
    explanationTemplate: "Reply-To domain differs from the sender domain, a common spoofing pattern.",
    patterns: [],
  },
  "EML-002": {
    id: "EML-002",
    title: "Display-Name Impersonation",
    category: "impersonation",
    severity: "high",
    weight: 24,
    description: "Display name references a brand or executive role not matching the sender domain.",
    explanationTemplate: "Sender display name impersonates a brand or organizational role on an unofficial domain.",
    patterns: [],
  },
  "EML-003": {
    id: "EML-003",
    title: "Lookalike Sender Domain",
    category: "impersonation",
    severity: "critical",
    weight: 32,
    description: "Sender domain embeds a protected brand name outside official domains.",
    explanationTemplate: "Sender email domain mimics a known brand outside its official domains.",
    patterns: [],
  },
  "EML-004": {
    id: "EML-004",
    title: "Unusual Sender Address Pattern",
    category: "impersonation",
    severity: "medium",
    weight: 14,
    description: "Sender address contains numeric/obfuscated patterns or high-risk TLD.",
    explanationTemplate: "Sender address shows automated or high-risk naming/TLD characteristics.",
    patterns: [],
  },
  "EML-005": {
    id: "EML-005",
    title: "Email Authentication Failure (SPF/DKIM/DMARC)",
    category: "impersonation",
    severity: "high",
    weight: 24,
    description: "Raw headers report explicit SPF, DKIM, or DMARC failure.",
    explanationTemplate: "Email authentication headers explicitly failed SPF, DKIM, or DMARC checks.",
    patterns: [],
  },
};

export function evaluateEmailRules(
  processed: ProcessedEmail,
  subject: string,
  body: string,
): RawRuleMatch[] {
  const normalizedContent = normalizeTextInput(`${subject}\n${body}`);
  const matches: RawRuleMatch[] = evaluateDetectionRules(normalizedContent);

  if (processed.hasSenderReplyToMismatch && processed.replyTo) {
    matches.push({
      rule: EMAIL_RULES["EML-001"]!,
      confidence: 0.9,
      evidenceText: `${processed.senderDomain} -> ${processed.replyToDomain}`,
      context: `Sender '${processed.senderEmail}' mismatches Reply-To '${processed.replyTo}'`,
    });
  }

  if (processed.impersonatedBrandOrRole && processed.displayName) {
    matches.push({
      rule: EMAIL_RULES["EML-002"]!,
      confidence: 0.9,
      evidenceText: `${processed.displayName} <${processed.senderDomain}>`,
      context: `Display name '${processed.displayName}' references '${processed.impersonatedBrandOrRole}' from '${processed.senderDomain}'`,
    });
  }

  if (processed.lookalikeSenderBrand) {
    matches.push({
      rule: EMAIL_RULES["EML-003"]!,
      confidence: 0.92,
      evidenceText: processed.senderDomain,
      context: `Sender domain '${processed.senderDomain}' embeds '${processed.lookalikeSenderBrand}'`,
    });
  }

  if (processed.isUnusualSenderAddress) {
    matches.push({
      rule: EMAIL_RULES["EML-004"]!,
      confidence: 0.78,
      evidenceText: processed.senderEmail,
      context: `Unusual sender address pattern '${processed.senderEmail}'`,
    });
  }

  const { spf, dkim, dmarc } = processed.authSummary;
  if ([spf, dkim, dmarc].some((s) => s === "fail" || s === "softfail")) {
    matches.push({
      rule: EMAIL_RULES["EML-005"]!,
      confidence: 0.92,
      evidenceText: `SPF:${spf} DKIM:${dkim} DMARC:${dmarc}`,
      context: processed.authSummary.summary,
    });
  }

  return matches;
}
