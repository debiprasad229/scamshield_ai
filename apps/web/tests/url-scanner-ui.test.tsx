import assert from "node:assert/strict";
import { describe, it } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { UrlAnalysisResult } from "@scamshield/shared";
import { UrlAnalysisResultView } from "../src/components/common/UrlAnalysisResultView.js";

describe("URL Scanner UI Rendering Tests", () => {
  it("renders domain structure, redacted URL, reputation status, and fallback notice safely", () => {
    const mockUrlResult: UrlAnalysisResult = {
      scanType: "url",
      riskScore: 86,
      riskLevel: "CRITICAL",
      classification: "CRITICAL_THREAT",
      summary: "Lookalike bank domain paired with login path.",
      detectedIndicators: [
        {
          ruleId: "URL-004",
          title: "Lookalike Brand Domain",
          category: "impersonation",
          severity: "critical",
          confidence: 0.92,
          evidenceText: "chase-verify.example.net",
          explanation: "Impersonates Chase on an unofficial domain.",
          scoreContribution: 40,
          source: "deterministic",
        },
      ],
      matchedRules: ["URL-004"],
      evidence: [
        {
          id: "EVD-01",
          ruleId: "URL-004",
          category: "impersonation",
          snippet: "chase-verify.example.net",
          context: "Lookalike hostname",
          source: "deterministic",
        },
      ],
      explanation: "Deterministic fallback applied.",
      recommendations: ["Do not enter credentials on this website."],
      analyzedAt: new Date().toISOString(),
      engineVersion: "1.0.0",
      analysisMode: "deterministic_fallback",
      aiStatus: "unavailable",
      fallbackUsed: true,
      fallbackReason: "GEMINI_API_KEY is not configured.",
      urlInfo: {
        protocol: "https",
        hostname: "chase-verify.example.net",
        subdomainCount: 1,
        pathname: "/login",
        hasQueryParams: true,
        redactedUrl: "https://chase-verify.example.net/login?session=***",
        isIpHost: false,
        isShortener: false,
        isPunycode: false,
        lookalikeTarget: "chase",
        suspiciousPathKeywords: ["login"],
        suspiciousQueryKeys: ["session"],
      },
      reputation: {
        provider: "google_safe_browsing",
        status: "unavailable",
        summary: "URL reputation provider is not configured on the server.",
        matchedThreatTypes: [],
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(UrlAnalysisResultView, { result: mockUrlResult }),
    );
    assert.ok(html.includes("chase-verify.example.net"));
    assert.ok(html.includes("session=***"));
    assert.ok(html.includes("UNAVAILABLE"));
    assert.ok(html.includes("Deterministic Fallback Analysis Active"));
    assert.ok(html.includes("Lookalike: chase"));
  });
});
