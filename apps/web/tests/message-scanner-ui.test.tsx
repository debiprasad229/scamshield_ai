import assert from "node:assert/strict";
import { describe, it } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DetectionResult } from "@scamshield/shared";
import { DetectionResultView } from "../src/components/common/DetectionResultView.js";
import { ErrorState } from "../src/components/common/ErrorState.js";
import { LoadingState } from "../src/components/common/LoadingState.js";

describe("Message Scanner UI State Rendering Tests", () => {
  it("renders loading state cleanly", () => {
    const html = renderToStaticMarkup(
      React.createElement(LoadingState, {
        label: "Running hybrid scam analysis...",
        detail: "Evaluating deterministic rules and Gemini contextual signals.",
      }),
    );
    assert.ok(html.includes("Running hybrid scam analysis..."));
  });

  it("renders error state cleanly", () => {
    const html = renderToStaticMarkup(
      React.createElement(ErrorState, {
        title: "Message Analysis Failed",
        message: "API request failed with status 500",
      }),
    );
    assert.ok(html.includes("Message Analysis Failed"));
    assert.ok(html.includes("API request failed with status 500"));
  });

  it("renders hybrid success and fallback states without raw HTML injection", () => {
    const mockResult: DetectionResult = {
      scanType: "message",
      riskScore: 72,
      riskLevel: "HIGH",
      classification: "HIGH_RISK_SCAM",
      summary: "High-risk phishing lure detected.",
      detectedIndicators: [
        {
          ruleId: "CRED-001",
          title: "OTP Solicitation",
          category: "credential_theft",
          severity: "critical",
          confidence: 0.95,
          evidenceText: "<script>alert(1)</script> share your OTP",
          explanation: "Requests a one-time passcode.",
          scoreContribution: 41,
          source: "deterministic",
        },
      ],
      matchedRules: ["CRED-001"],
      evidence: [
        {
          id: "EVD-01",
          ruleId: "CRED-001",
          category: "credential_theft",
          snippet: "share your OTP",
          context: "OTP request",
          source: "deterministic",
        },
      ],
      explanation: "Deterministic fallback applied.",
      recommendations: ["Never share OTPs via messages."],
      analyzedAt: new Date().toISOString(),
      engineVersion: "1.0.0",
      analysisMode: "deterministic_fallback",
      aiStatus: "unavailable",
      fallbackUsed: true,
      fallbackReason: "GEMINI_API_KEY is not configured.",
    };

    const html = renderToStaticMarkup(
      React.createElement(DetectionResultView, { result: mockResult }),
    );
    assert.ok(html.includes("72"));
    assert.ok(html.includes("HIGH RISK"));
    assert.ok(html.includes("Deterministic Fallback Analysis Active"));
    assert.ok(!html.includes("<script>alert(1)</script>"));
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  });
});
