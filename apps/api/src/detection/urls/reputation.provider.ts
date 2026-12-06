import type { ReputationCheckResult } from "@scamshield/shared";
import { z } from "zod";
import { env } from "../../config/env.js";

export interface UrlReputationProvider {
  checkUrl(redactedOrSafeUrl: string): Promise<ReputationCheckResult>;
}

const safeBrowsingResponseSchema = z.object({
  matches: z
    .array(
      z.object({
        threatType: z.string().optional(),
      }),
    )
    .optional(),
});

/**
 * Optional Google Safe Browsing v4 lookup provider.
 * Operates strictly server-side without visiting the submitted URL.
 * Clearly distinguishes 'unavailable' / 'timeout' / 'error' from 'clean'.
 */
export class GoogleSafeBrowsingProvider implements UrlReputationProvider {
  async checkUrl(targetUrl: string): Promise<ReputationCheckResult> {
    if (!env.SAFE_BROWSING_API_KEY) {
      return {
        provider: "google_safe_browsing",
        status: "unavailable",
        summary:
          "URL reputation provider is not configured on the server; relying on deterministic and AI analysis.",
        matchedThreatTypes: [],
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.SAFE_BROWSING_TIMEOUT_MS);

    try {
      const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(
        env.SAFE_BROWSING_API_KEY,
      )}`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          client: {
            clientId: "scamshield-ai",
            clientVersion: "1.0.0",
          },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url: targetUrl }],
          },
        }),
      });

      if (!response.ok) {
        return {
          provider: "google_safe_browsing",
          status: "error",
          summary: `Reputation provider returned HTTP ${response.status}. Reputation remains unverified.`,
          matchedThreatTypes: [],
        };
      }

      const raw: unknown = await response.json();
      const parsed = safeBrowsingResponseSchema.safeParse(raw);
      if (!parsed.success) {
        return {
          provider: "google_safe_browsing",
          status: "error",
          summary: "Reputation provider returned an unexpected response format.",
          matchedThreatTypes: [],
        };
      }

      const threatTypes = Array.from(
        new Set(
          (parsed.data.matches ?? [])
            .map((m) => m.threatType)
            .filter((t): t is string => typeof t === "string" && t.length > 0),
        ),
      );

      if (threatTypes.length > 0) {
        return {
          provider: "google_safe_browsing",
          status: "flagged",
          summary: `Reputation provider flagged this URL (${threatTypes.join(", ")}).`,
          matchedThreatTypes: threatTypes,
        };
      }

      return {
        provider: "google_safe_browsing",
        status: "clean",
        summary:
          "No known threat matches were returned by the reputation provider. Absence of a match does not guarantee a site is safe.",
        matchedThreatTypes: [],
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return {
          provider: "google_safe_browsing",
          status: "timeout",
          summary: "URL reputation lookup timed out; reputation remains unverified.",
          matchedThreatTypes: [],
        };
      }
      return {
        provider: "google_safe_browsing",
        status: "error",
        summary: "URL reputation lookup failed; reputation remains unverified.",
        matchedThreatTypes: [],
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export const urlReputationProvider = new GoogleSafeBrowsingProvider();
