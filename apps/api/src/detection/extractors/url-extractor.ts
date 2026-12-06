import type { ExtractedUrlInfo } from "../types/index.js";

const URL_CANDIDATE_REGEX = /https?:\/\/[^\s<>"')\]}]+/gi;
export const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export const SHORTENER_DOMAINS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "rb.gy",
  "is.gd",
  "cutt.ly",
  "shorturl.at",
  "tiny.cc",
]);

interface ProtectedBrandSpec {
  readonly brand: string;
  readonly officialDomains: readonly string[];
}

export const PROTECTED_BRANDS: readonly ProtectedBrandSpec[] = [
  { brand: "paypal", officialDomains: ["paypal.com"] },
  { brand: "chase", officialDomains: ["chase.com"] },
  { brand: "bankofamerica", officialDomains: ["bankofamerica.com"] },
  { brand: "wellsfargo", officialDomains: ["wellsfargo.com"] },
  { brand: "citibank", officialDomains: ["citi.com", "citibank.com"] },
  { brand: "amazon", officialDomains: ["amazon.com", "amazon.co.uk", "amazon.in"] },
  { brand: "apple", officialDomains: ["apple.com", "icloud.com"] },
  { brand: "microsoft", officialDomains: ["microsoft.com", "live.com", "outlook.com"] },
  { brand: "usps", officialDomains: ["usps.com"] },
  { brand: "fedex", officialDomains: ["fedex.com"] },
  { brand: "dhl", officialDomains: ["dhl.com"] },
  { brand: "ups", officialDomains: ["ups.com"] },
  { brand: "coinbase", officialDomains: ["coinbase.com"] },
  { brand: "binance", officialDomains: ["binance.com"] },
];

const SUSPICIOUS_PLACEMENT_CONTEXT_REGEX =
  /\b(click|tap|verify|confirm|login|sign\s*in|update|pay|claim|unlock|resolve)\b.{0,40}$/i;

function trimTrailingPunctuation(url: string): string {
  return url.replace(/[.,!?;:]+$/, "");
}

export function isOfficialDomain(hostname: string, officialDomains: readonly string[]): boolean {
  return officialDomains.some(
    (official) => hostname === official || hostname.endsWith(`.${official}`),
  );
}

export function detectLookalikeBrand(hostname: string): string | undefined {
  const collapsed = hostname.replace(/[^a-z0-9.]/g, "");
  for (const spec of PROTECTED_BRANDS) {
    if (isOfficialDomain(hostname, spec.officialDomains)) {
      continue;
    }
    if (collapsed.includes(spec.brand)) {
      return spec.brand;
    }
  }
  return undefined;
}

/**
 * Extracts and statically inspects URLs present in normalized text.
 * Never performs network requests or fetches user-submitted URLs.
 */
export function extractUrlsFromText(normalizedText: string): ExtractedUrlInfo[] {
  const results: ExtractedUrlInfo[] = [];
  const seen = new Set<string>();

  for (const match of normalizedText.matchAll(URL_CANDIDATE_REGEX)) {
    const rawCandidate = trimTrailingPunctuation(match[0]);
    if (seen.has(rawCandidate)) {
      continue;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawCandidate);
    } catch {
      continue;
    }

    seen.add(rawCandidate);
    const hostname = parsed.hostname.toLowerCase();
    const isIpHost = IPV4_REGEX.test(hostname);
    const isShortener = SHORTENER_DOMAINS.has(hostname);
    const isPunycode = hostname.split(".").some((label) => label.startsWith("xn--"));
    const lookalikeTarget = detectLookalikeBrand(hostname);

    const matchIndex = match.index ?? 0;
    const precedingWindow = normalizedText.slice(Math.max(0, matchIndex - 65), matchIndex);
    const suspiciousPlacement = SUSPICIOUS_PLACEMENT_CONTEXT_REGEX.test(precedingWindow);

    results.push({
      rawUrl: rawCandidate,
      normalizedUrl: parsed.toString(),
      hostname,
      isIpHost,
      isShortener,
      isPunycode,
      ...(lookalikeTarget ? { lookalikeTarget } : {}),
      suspiciousPlacement,
    });
  }

  return results;
}
