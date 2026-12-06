import { isIP } from "node:net";
import type { UrlComponentInfo } from "@scamshield/shared";
import {
  SHORTENER_DOMAINS,
  detectLookalikeBrand,
} from "../extractors/url-extractor.js";
import { validateSafeHttpUrl } from "./ssrf-guard.js";

const SUSPICIOUS_PATH_KEYWORDS = [
  "login",
  "signin",
  "sign-in",
  "verify",
  "verification",
  "authenticate",
  "password",
  "reset-password",
  "update-billing",
  "wallet",
  "claim",
  "unlock",
  "suspend",
  "confirm",
  "otp",
  "sso",
  "oauth",
] as const;

const SUSPICIOUS_QUERY_KEYS = new Set([
  "token",
  "session",
  "verify",
  "otp",
  "code",
  "password",
  "passcode",
  "redirect",
  "redirect_uri",
  "next",
  "continue",
  "return_url",
  "callback",
  "auth",
]);

export interface ProcessedUrl {
  readonly parsed: URL;
  readonly hasEmbeddedCredentials: boolean;
  readonly hasSuspiciousSecurityHostTerms: boolean;
  readonly info: UrlComponentInfo;
}

function buildRedactedUrl(parsed: URL): string {
  const cloned = new URL(parsed.toString());
  if (cloned.username) cloned.username = "***";
  if (cloned.password) cloned.password = "***";

  const keys = Array.from(cloned.searchParams.keys());
  for (const key of keys) {
    cloned.searchParams.set(key, "***");
  }
  return cloned.toString();
}

function countSubdomains(hostname: string, isIpHost: boolean): number {
  if (isIpHost) return 0;
  const labels = hostname.split(".").filter(Boolean);
  // Treat standard domain.tld as 0 subdomains; www.domain.tld -> 1; a.b.c.domain.tld -> 3
  return Math.max(0, labels.length - 2);
}

/**
 * Safely validates, normalizes, and decomposes a user-submitted URL without
 * performing any outbound network fetch.
 */
export function processSubmittedUrl(rawUrl: string): ProcessedUrl {
  const parsed = validateSafeHttpUrl(rawUrl);
  const protocol = parsed.protocol === "https:" ? "https" : "http";
  const hostname = parsed.hostname.toLowerCase();
  const cleanHost = hostname.replace(/^\[|\]$/g, "");
  const isIpHost = isIP(cleanHost) !== 0;
  const isShortener = SHORTENER_DOMAINS.has(hostname);
  const isPunycode = hostname.split(".").some((label) => label.startsWith("xn--"));
  const lookalikeTarget = detectLookalikeBrand(hostname);
  const subdomainCount = countSubdomains(hostname, isIpHost);

  const lowerPath = parsed.pathname.toLowerCase();
  const suspiciousPathKeywords = SUSPICIOUS_PATH_KEYWORDS.filter((kw) =>
    lowerPath.includes(kw),
  );

  const queryKeys = Array.from(parsed.searchParams.keys());
  const suspiciousQueryKeys = Array.from(
    new Set(queryKeys.filter((k) => SUSPICIOUS_QUERY_KEYS.has(k.toLowerCase()))),
  );

  const hasEmbeddedCredentials = Boolean(parsed.username || parsed.password);
  const hasSuspiciousSecurityHostTerms =
    !isIpHost &&
    /(?:secure|verify|alert|login|support|billing|update|account)[.-]/i.test(hostname) &&
    Boolean(lookalikeTarget || subdomainCount >= 2);

  return {
    parsed,
    hasEmbeddedCredentials,
    hasSuspiciousSecurityHostTerms,
    info: {
      protocol,
      hostname,
      ...(parsed.port ? { port: parsed.port } : {}),
      subdomainCount,
      pathname: parsed.pathname || "/",
      hasQueryParams: queryKeys.length > 0,
      redactedUrl: buildRedactedUrl(parsed),
      isIpHost,
      isShortener,
      isPunycode,
      ...(lookalikeTarget ? { lookalikeTarget } : {}),
      suspiciousPathKeywords: [...suspiciousPathKeywords],
      suspiciousQueryKeys,
    },
  };
}
