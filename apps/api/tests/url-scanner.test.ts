import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  urlAnalysisResultSchema,
  type GeminiStructuredOutput,
  type ReputationCheckResult,
} from "@scamshield/shared";
import { UrlAiService } from "../src/ai/services/url-ai.service.js";
import type { AiJsonProvider, AiProviderResponse } from "../src/ai/types/index.js";
import { analyzeUrlHybrid } from "../src/detection/hybrid/hybrid-url-aggregator.js";
import type { UrlReputationProvider } from "../src/detection/urls/reputation.provider.js";
import {
  assertSafeOutboundTarget,
  isBlockedIpAddress,
  validateSafeHttpUrl,
} from "../src/detection/urls/ssrf-guard.js";
import { processSubmittedUrl } from "../src/detection/urls/url-processor.js";

function createMockAi(response: AiProviderResponse): UrlAiService {
  const provider: AiJsonProvider = {
    async generateStructuredJson() {
      return response;
    },
  };
  return new UrlAiService(provider);
}

function createMockReputation(result: ReputationCheckResult): UrlReputationProvider {
  return {
    async checkUrl() {
      return result;
    },
  };
}

const UNAVAILABLE_REP: ReputationCheckResult = {
  provider: "google_safe_browsing",
  status: "unavailable",
  summary: "Reputation provider unavailable.",
  matchedThreatTypes: [],
};

const SAFE_AI_JSON: GeminiStructuredOutput = {
  classification: "LIKELY_SAFE",
  confidence: 0.92,
  summary: "Official domain with no deceptive structural indicators.",
  detectedIndicators: [],
  evidence: [],
  reasoning: "Matches official brand domain.",
  recommendations: ["Verify you are on the expected domain before signing in."],
};

const PHISHING_AI_JSON: GeminiStructuredOutput = {
  classification: "HIGH_RISK_SCAM",
  confidence: 0.9,
  summary: "The URL impersonates a bank brand on an unofficial domain with a login path.",
  detectedIndicators: [
    {
      title: "Phishing Login Path",
      category: "credential_theft",
      severity: "high",
      confidence: 0.88,
      evidenceText: "/login",
      explanation: "Login path on an impersonated domain.",
    },
  ],
  evidence: [
    {
      category: "credential_theft",
      snippet: "/login",
      context: "Authentication path on lookalike host.",
    },
  ],
  reasoning: "Brand impersonation combined with credential collection path.",
  recommendations: ["Do not enter credentials on this website."],
};

describe("URL Processor, SSRF Guard & Hybrid URL Scanner Tests", () => {
  it("accepts valid HTTP and HTTPS URLs and redacts query values", () => {
    const httpUrl = processSubmittedUrl("http://example.com/path?token=secret123&next=home");
    assert.equal(httpUrl.info.protocol, "http");
    assert.equal(httpUrl.info.redactedUrl, "http://example.com/path?token=***&next=***");

    const httpsUrl = processSubmittedUrl("https://www.chase.com");
    assert.equal(httpsUrl.info.protocol, "https");
    assert.equal(httpsUrl.info.hostname, "www.chase.com");
  });

  it("rejects malformed URLs and unsupported schemes", () => {
    assert.throws(() => validateSafeHttpUrl("not-a-url"), /Malformed URL/);
    assert.throws(() => validateSafeHttpUrl("javascript:alert(1)"), /Unsupported URL protocol/);
    assert.throws(() => validateSafeHttpUrl("file:///etc/passwd"), /Unsupported URL protocol/);
    assert.throws(() => validateSafeHttpUrl("ftp://example.com/file"), /Unsupported URL protocol/);
  });

  it("blocks loopback, private, link-local, and cloud metadata SSRF targets", async () => {
    const blockedUrls = [
      "http://127.0.0.1/admin",
      "http://localhost:8080/internal",
      "http://10.0.0.5/secret",
      "http://172.16.0.10/status",
      "http://192.168.1.1/router",
      "http://169.254.169.254/latest/meta-data/",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://[::1]:3000/",
    ];

    for (const target of blockedUrls) {
      assert.throws(() => validateSafeHttpUrl(target), /blocked/i, `Should block ${target}`);
    }

    assert.equal(isBlockedIpAddress("127.0.0.1"), true);
    assert.equal(isBlockedIpAddress("10.1.2.3"), true);
    assert.equal(isBlockedIpAddress("169.254.169.254"), true);
    assert.equal(isBlockedIpAddress("8.8.8.8"), false);

    // DNS-resolved private IP SSRF check
    await assert.rejects(
      () => assertSafeOutboundTarget("https://rebind.example.com", async () => ["127.0.0.1"]),
      /private or loopback/i,
    );
  });

  it("detects URL shorteners, raw IP hosts, punycode, lookalikes, deep subdomains, and suspicious paths/queries", async () => {
    const aiUnavailable = createMockAi({
      ok: false,
      status: "unavailable",
      reason: "No key",
    });

    const shortener = await analyzeUrlHybrid(
      { url: "https://bit.ly/verify-now" },
      { aiService: aiUnavailable, reputationProvider: createMockReputation(UNAVAILABLE_REP) },
    );
    assert.ok(shortener.matchedRules.includes("URL-001"));

    const ipUrl = await analyzeUrlHybrid(
      { url: "http://203.0.113.42/login" },
      { aiService: aiUnavailable, reputationProvider: createMockReputation(UNAVAILABLE_REP) },
    );
    assert.ok(ipUrl.matchedRules.includes("URL-002"));
    assert.ok(ipUrl.matchedRules.includes("URL-009"));
    assert.ok(ipUrl.riskScore >= 60);

    const punycode = await analyzeUrlHybrid(
      { url: "https://xn--pple-43d.com/signin" },
      { aiService: aiUnavailable, reputationProvider: createMockReputation(UNAVAILABLE_REP) },
    );
    assert.ok(punycode.matchedRules.includes("URL-003"));
    assert.ok(punycode.riskScore >= 60);

    const lookalike = await analyzeUrlHybrid(
      { url: "https://secure-verify-chase-alerts.example.net/login?session=verify" },
      { aiService: aiUnavailable, reputationProvider: createMockReputation(UNAVAILABLE_REP) },
    );
    assert.ok(lookalike.matchedRules.includes("URL-004"));
    assert.ok(lookalike.matchedRules.includes("URL-009"));
    assert.ok(lookalike.riskScore >= 80);
    assert.equal(lookalike.riskLevel, "CRITICAL");

    const deepSubdomain = await analyzeUrlHybrid(
      { url: "https://a.b.c.d.example.org/reset-password?token=abc" },
      { aiService: aiUnavailable, reputationProvider: createMockReputation(UNAVAILABLE_REP) },
    );
    assert.ok(deepSubdomain.matchedRules.includes("URL-005"));
    assert.ok(deepSubdomain.matchedRules.includes("URL-006"));
    assert.ok(deepSubdomain.matchedRules.includes("URL-007"));
  });

  it("classifies legitimate banking and delivery URLs as LOW risk", async () => {
    const safeAi = createMockAi({
      ok: true,
      rawText: JSON.stringify(SAFE_AI_JSON),
      model: "mock-gemini",
    });
    const cleanRep = createMockReputation({
      provider: "google_safe_browsing",
      status: "clean",
      summary: "No known threat matches returned.",
      matchedThreatTypes: [],
    });

    const bank = await analyzeUrlHybrid(
      { url: "https://www.chase.com" },
      { aiService: safeAi, reputationProvider: cleanRep },
    );
    assert.equal(bank.riskLevel, "LOW");
    assert.ok(bank.riskScore < 30);
    assert.equal(bank.reputation.status, "clean");

    const delivery = await analyzeUrlHybrid(
      { url: "https://www.fedex.com/en-us/tracking.html" },
      { aiService: safeAi, reputationProvider: cleanRep },
    );
    assert.equal(delivery.riskLevel, "LOW");
    assert.ok(delivery.riskScore < 30);
  });

  it("handles Gemini success, fallback, reputation flagged, and duplicate evidence deduplication", async () => {
    const phishingAi = createMockAi({
      ok: true,
      rawText: JSON.stringify(PHISHING_AI_JSON),
      model: "mock-gemini",
    });

    const hybridRes = await analyzeUrlHybrid(
      { url: "https://secure-verify-chase-alerts.example.net/login?session=verify" },
      { aiService: phishingAi, reputationProvider: createMockReputation(UNAVAILABLE_REP) },
    );
    assert.equal(hybridRes.analysisMode, "hybrid");
    assert.equal(hybridRes.fallbackUsed, false);
    assert.equal(hybridRes.reputation.status, "unavailable");
    assert.ok(urlAnalysisResultSchema.safeParse(hybridRes).success);

    // Duplicate Gemini credential_theft indicator on '/login' should be deduplicated against URL-006/URL-009
    const geminiCredIndicators = hybridRes.detectedIndicators.filter(
      (i) => i.source === "gemini" && i.category === "credential_theft",
    );
    assert.equal(geminiCredIndicators.length, 0);

    // Flagged reputation elevates risk even on an unfamiliar domain
    const flaggedRep = createMockReputation({
      provider: "google_safe_browsing",
      status: "flagged",
      summary: "Flagged for SOCIAL_ENGINEERING.",
      matchedThreatTypes: ["SOCIAL_ENGINEERING"],
    });
    const flaggedRes = await analyzeUrlHybrid(
      { url: "https://unfamiliar-site.example.org" },
      {
        aiService: createMockAi({ ok: false, status: "timeout", reason: "Timed out" }),
        reputationProvider: flaggedRep,
      },
    );
    assert.equal(flaggedRes.fallbackUsed, true);
    assert.equal(flaggedRes.reputation.status, "flagged");
    assert.ok(flaggedRes.riskScore >= 75);
    assert.ok(flaggedRes.matchedRules.includes("REP-001"));
  });
});
