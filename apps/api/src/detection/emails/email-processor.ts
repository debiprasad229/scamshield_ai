import type { EmailAnalyzeRequest, EmailAuthStatus, EmailAuthSummary } from "@scamshield/shared";
import {
  PROTECTED_BRANDS,
  detectLookalikeBrand,
  extractUrlsFromText,
  isOfficialDomain,
} from "../extractors/url-extractor.js";
import type { ExtractedUrlInfo } from "../types/index.js";

const FREE_WEBMAIL_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "mail.com",
  "gmx.com",
]);

const EXECUTIVE_OR_ORG_KEYWORDS = [
  "payroll",
  "hr department",
  "human resources",
  "bank security",
  "fraud department",
  "customer support",
  "tax authority",
  "irs",
  "ceo",
  "cfo",
] as const;

export interface ProcessedEmail {
  readonly senderEmail: string;
  readonly senderLocalPart: string;
  readonly senderDomain: string;
  readonly displayName?: string;
  readonly replyTo?: string;
  readonly replyToDomain?: string;
  readonly hasSenderReplyToMismatch: boolean;
  readonly impersonatedBrandOrRole?: string;
  readonly lookalikeSenderBrand?: string;
  readonly isUnusualSenderAddress: boolean;
  readonly extractedUrls: readonly ExtractedUrlInfo[];
  readonly authSummary: EmailAuthSummary;
}

function parseEmailDomain(email: string): { localPart: string; domain: string } {
  const atIdx = email.lastIndexOf("@");
  if (atIdx <= 0 || atIdx === email.length - 1) {
    return { localPart: email.toLowerCase(), domain: "unknown" };
  }
  return {
    localPart: email.slice(0, atIdx).toLowerCase(),
    domain: email.slice(atIdx + 1).toLowerCase(),
  };
}

function parseAuthMechanism(headers: string, mechanism: "spf" | "dkim" | "dmarc"): EmailAuthStatus {
  const regex = new RegExp(`\\b${mechanism}=(pass|fail|softfail|none|neutral|temperror|permerror)\\b`, "i");
  const match = regex.exec(headers);
  if (!match?.[1]) {
    if (mechanism === "spf" && /Received-SPF:\s*(pass|fail|softfail|none)/i.test(headers)) {
      const spfMatch = /Received-SPF:\s*(pass|fail|softfail|none)/i.exec(headers);
      if (spfMatch?.[1]) {
        return spfMatch[1].toLowerCase() as EmailAuthStatus;
      }
    }
    if (mechanism === "dkim" && /^DKIM-Signature:/im.test(headers)) {
      return "none";
    }
    return "missing";
  }

  const val = match[1].toLowerCase();
  if (val === "pass") return "pass";
  if (val === "fail" || val === "permerror") return "fail";
  if (val === "softfail" || val === "temperror" || val === "neutral") return "softfail";
  return "none";
}

function buildAuthSummary(rawHeaders?: string): EmailAuthSummary {
  if (!rawHeaders || rawHeaders.trim().length === 0) {
    return {
      spf: "missing",
      dkim: "missing",
      dmarc: "missing",
      summary:
        "No raw email headers were provided; SPF, DKIM, and DMARC authentication status is missing and unverified.",
    };
  }

  const spf = parseAuthMechanism(rawHeaders, "spf");
  const dkim = parseAuthMechanism(rawHeaders, "dkim");
  const dmarc = parseAuthMechanism(rawHeaders, "dmarc");

  const hasFailure = [spf, dkim, dmarc].some((s) => s === "fail" || s === "softfail");
  const allMissing = spf === "missing" && dkim === "missing" && dmarc === "missing";
  const allPass = spf === "pass" && dkim === "pass" && dmarc === "pass";

  let summary: string;
  if (hasFailure) {
    summary = `Explicit email authentication failure detected (SPF: ${spf}, DKIM: ${dkim}, DMARC: ${dmarc}).`;
  } else if (allMissing) {
    summary =
      "Provided headers did not contain SPF, DKIM, or DMARC results; authentication remains unverified.";
  } else if (allPass) {
    summary =
      "SPF, DKIM, and DMARC reported pass in provided headers. Passing authentication does not guarantee an email is legitimate or free of social engineering.";
  } else {
    summary = `Partial email authentication results parsed (SPF: ${spf}, DKIM: ${dkim}, DMARC: ${dmarc}).`;
  }

  return { spf, dkim, dmarc, summary };
}

function detectDisplayNameImpersonation(
  displayName: string | undefined,
  senderDomain: string,
): string | undefined {
  if (!displayName) return undefined;
  const lowerDisplay = displayName.toLowerCase();

  for (const spec of PROTECTED_BRANDS) {
    if (lowerDisplay.includes(spec.brand) && !isOfficialDomain(senderDomain, spec.officialDomains)) {
      return spec.brand;
    }
  }

  const matchedRole = EXECUTIVE_OR_ORG_KEYWORDS.find((kw) => lowerDisplay.includes(kw));
  if (matchedRole && FREE_WEBMAIL_DOMAINS.has(senderDomain)) {
    return matchedRole;
  }

  return undefined;
}

function detectUnusualSenderAddress(localPart: string, senderDomain: string): boolean {
  const digitCount = (localPart.match(/\d/g) ?? []).length;
  const hasManyDigits = digitCount >= 5 && localPart.length >= 10;
  const hasSuspiciousPrefix =
    /(?:security|verify|alert|billing|support|refund|payroll)[._-]?\d+/i.test(localPart);
  const suspiciousTld = /\.(?:xyz|top|tk|ml|ga|cf|gq|click|loan)$/i.test(senderDomain);
  return hasManyDigits || hasSuspiciousPrefix || suspiciousTld;
}

export function processSubmittedEmail(input: EmailAnalyzeRequest): ProcessedEmail {
  const { localPart, domain: senderDomain } = parseEmailDomain(input.senderEmail);
  const replyToDomain = input.replyTo ? parseEmailDomain(input.replyTo).domain : undefined;
  const hasSenderReplyToMismatch = Boolean(
    input.replyTo && replyToDomain && replyToDomain !== senderDomain,
  );

  const impersonatedBrandOrRole = detectDisplayNameImpersonation(
    input.displayName,
    senderDomain,
  );
  const lookalikeSenderBrand = detectLookalikeBrand(senderDomain);
  const isUnusualSenderAddress = detectUnusualSenderAddress(localPart, senderDomain);
  const extractedUrls = extractUrlsFromText(`${input.subject}\n${input.body}`);
  const authSummary = buildAuthSummary(input.rawHeaders);

  return {
    senderEmail: input.senderEmail,
    senderLocalPart: localPart,
    senderDomain,
    ...(input.displayName ? { displayName: input.displayName } : {}),
    ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    ...(replyToDomain ? { replyToDomain } : {}),
    hasSenderReplyToMismatch,
    ...(impersonatedBrandOrRole ? { impersonatedBrandOrRole } : {}),
    ...(lookalikeSenderBrand ? { lookalikeSenderBrand } : {}),
    isUnusualSenderAddress,
    extractedUrls,
    authSummary,
  };
}
