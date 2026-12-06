import assert from "node:assert/strict";
import { describe, it } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { EmailAnalysisResult, ImageAnalysisResult } from "@scamshield/shared";
import { EmailAnalysisResultView } from "../src/components/common/EmailAnalysisResultView.js";
import { ImageAnalysisResultView } from "../src/components/common/ImageAnalysisResultView.js";

describe("Email & Screenshot Analyzer UI Rendering Tests", () => {
  it("renders EmailAnalysisResultView with auth badges and mismatch indicator", () => {
    const mockEmail: EmailAnalysisResult = {
      scanType: "email",
      riskScore: 84,
      riskLevel: "CRITICAL",
      classification: "CRITICAL_THREAT",
      summary: "Phishing email impersonating PayPal.",
      detectedIndicators: [],
      matchedRules: ["EML-001"],
      evidence: [],
      explanation: "Deterministic fallback applied.",
      recommendations: ["Verify via official website."],
      analyzedAt: new Date().toISOString(),
      engineVersion: "1.0.0",
      analysisMode: "deterministic_fallback",
      aiStatus: "unavailable",
      fallbackUsed: true,
      fallbackReason: "GEMINI_API_KEY is not configured.",
      emailMeta: {
        senderEmail: "alerts@external.example",
        senderDomain: "external.example",
        displayName: "PayPal Security",
        replyTo: "scammer@gmail.com",
        hasSenderReplyToMismatch: true,
        extractedUrlCount: 1,
        authSummary: {
          spf: "fail",
          dkim: "missing",
          dmarc: "fail",
          summary: "Explicit email authentication failure detected.",
        },
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(EmailAnalysisResultView, { result: mockEmail }),
    );
    assert.ok(html.includes("REPLY-TO MISMATCH"));
    assert.ok(html.includes("SPF: FAIL"));
    assert.ok(html.includes("DKIM: MISSING"));
  });

  it("renders ImageAnalysisResultView with OCR preview and transaction disclaimer", () => {
    const mockImage: ImageAnalysisResult = {
      scanType: "image",
      riskScore: 45,
      riskLevel: "MEDIUM",
      classification: "SUSPICIOUS",
      summary: "Suspicious payment screenshot.",
      detectedIndicators: [],
      matchedRules: [],
      evidence: [],
      explanation: "Hybrid vision check.",
      recommendations: ["Verify inside your official banking app."],
      analyzedAt: new Date().toISOString(),
      engineVersion: "1.0.0",
      analysisMode: "hybrid",
      aiStatus: "completed",
      fallbackUsed: false,
      imageMeta: {
        mimeType: "image/png",
        sizeBytes: 2048,
        originalName: "receipt.png",
        ocr: {
          status: "completed",
          textPreview: "Payment Confirmed $500",
          charCount: 22,
          confidence: 90,
        },
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(ImageAnalysisResultView, { result: mockImage }),
    );
    assert.ok(html.includes("OCR COMPLETED"));
    assert.ok(html.includes("Payment Confirmed $500"));
    assert.ok(html.includes("never proves that a financial transaction occurred"));
  });
});
