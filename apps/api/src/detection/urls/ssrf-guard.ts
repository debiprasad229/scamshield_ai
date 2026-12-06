import { isIP } from "node:net";
import { AppError } from "../../utils/app-error.js";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

const BLOCKED_HOSTNAME_SUFFIXES = [".localhost", ".local", ".internal", ".arpa"] as const;

function parseIpv4Octets(ip: string): [number, number, number, number] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) {
    return null;
  }
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return [nums[0]!, nums[1]!, nums[2]!, nums[3]!];
}

/**
 * Checks whether an IPv4 or IPv6 address belongs to loopback, private, link-local,
 * CGNAT, cloud metadata, or reserved/unspecified ranges.
 */
export function isBlockedIpAddress(rawIp: string): boolean {
  const ip = rawIp.replace(/^\[|\]$/g, "").toLowerCase();
  const ipVersion = isIP(ip);
  if (ipVersion === 0) {
    return false;
  }

  if (ipVersion === 4) {
    const octets = parseIpv4Octets(ip);
    if (!octets) return true;
    const [a, b] = octets;

    if (a === 0) return true; // 0.0.0.0/8 unspecified
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT / Alibaba metadata
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  // IPv6 checks
  if (ip === "::" || ip === "::1") return true;
  if (ip.startsWith("fe80:") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) {
    return true; // link-local fe80::/10
  }
  if (ip.startsWith("fc") || ip.startsWith("fd")) {
    return true; // unique local fc00::/7
  }
  if (ip.startsWith("::ffff:")) {
    const mappedV4 = ip.slice("::ffff:".length);
    return isBlockedIpAddress(mappedV4);
  }
  return false;
}

export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (BLOCKED_HOSTNAMES.has(lower)) {
    return true;
  }
  if (BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => lower.endsWith(suffix))) {
    return true;
  }
  return isBlockedIpAddress(lower);
}

/**
 * Validates that a user-submitted URL uses HTTP/HTTPS, has a valid public-looking
 * hostname, and does not target loopback, private, link-local, or metadata addresses.
 */
export function validateSafeHttpUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new AppError({
      message: "Malformed URL. Provide a valid http:// or https:// URL.",
      statusCode: 400,
      code: "INVALID_URL",
    });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new AppError({
      message: `Unsupported URL protocol '${parsed.protocol}'. Only HTTP and HTTPS are allowed.`,
      statusCode: 400,
      code: "UNSUPPORTED_URL_SCHEME",
    });
  }

  if (!parsed.hostname) {
    throw new AppError({
      message: "URL must include a valid hostname.",
      statusCode: 400,
      code: "INVALID_URL",
    });
  }

  if (isBlockedHostname(parsed.hostname)) {
    throw new AppError({
      message:
        "URL targets a blocked internal, loopback, private, link-local, or metadata address.",
      statusCode: 400,
      code: "SSRF_BLOCKED_TARGET",
    });
  }

  return parsed;
}

/**
 * Validates resolved DNS addresses before any outbound HTTP request or redirect hop.
 * Provided as a reusable SSRF defense-in-depth guard for future outbound lookups.
 */
export async function assertSafeOutboundTarget(
  targetUrl: string,
  lookupAddresses: (hostname: string) => Promise<readonly string[]>,
): Promise<URL> {
  const parsed = validateSafeHttpUrl(targetUrl);
  const cleanHost = parsed.hostname.replace(/^\[|\]$/g, "");

  if (isIP(cleanHost) !== 0) {
    if (isBlockedIpAddress(cleanHost)) {
      throw new AppError({
        message: "Blocked outbound IP target.",
        statusCode: 400,
        code: "SSRF_BLOCKED_TARGET",
      });
    }
    return parsed;
  }

  const resolvedIps = await lookupAddresses(cleanHost);
  if (resolvedIps.length === 0) {
    throw new AppError({
      message: "Hostname did not resolve to any IP address.",
      statusCode: 400,
      code: "DNS_RESOLUTION_FAILED",
    });
  }

  for (const ip of resolvedIps) {
    if (isBlockedIpAddress(ip)) {
      throw new AppError({
        message: "Resolved IP address is in a blocked private or loopback range.",
        statusCode: 400,
        code: "SSRF_BLOCKED_TARGET",
      });
    }
  }

  return parsed;
}
