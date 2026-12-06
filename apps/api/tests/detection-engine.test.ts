import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectionResultSchema } from "@scamshield/shared";
import { resolveRiskBand } from "../src/detection/config/thresholds.js";
import { analyzeText } from "../src/detection/risk-engine.js";

describe("Detection Engine Unit Tests", () => {
  it("classifies legitimate bank notifications as LOW risk", () => {
    const result = analyzeText({
      text: "Chase Alert: Your monthly checking statement is ready to view at https://www.chase.com. For your security, never share your OTP or password with anyone.",
    });

    assert.equal(result.riskLevel, "LOW");
    assert.equal(result.classification, "LIKELY_SAFE");
    assert.ok(result.riskScore < 30);
    assert.ok(detectionResultSchema.safeParse(result).success);
  });

  it("classifies genuine delivery notifications as LOW risk", () => {
    const result = analyzeText({
      text: "FedEx: Your package 77123456 is out for delivery today. Track progress at https://www.fedex.com.",
    });

    assert.equal(result.riskLevel, "LOW");
    assert.equal(result.classification, "LIKELY_SAFE");
    assert.ok(result.riskScore < 30);
  });

  it("detects phishing messages with urgency, impersonation, and lookalike links", () => {
    const result = analyzeText({
      text: "Chase Security Alert: Your account will be suspended within 12 hours due to unauthorized login detected. Verify now at https://chase-verify-alerts.example.net/login and confirm your password.",
    });

    assert.ok(result.riskLevel === "HIGH" || result.riskLevel === "CRITICAL");
    assert.ok(result.riskScore >= 60);
    assert.ok(result.matchedRules.includes("URG-001"));
    assert.ok(result.matchedRules.includes("LNK-003"));
    assert.ok(result.matchedRules.includes("CRED-002"));
    assert.ok(result.recommendations.length >= 2);
  });

  it("detects OTP theft attempts", () => {
    const result = analyzeText({
      text: "Bank fraud department: Reply with your OTP verification code immediately to cancel an unauthorized transfer.",
    });

    assert.ok(result.riskScore >= 30);
    assert.ok(result.matchedRules.includes("CRED-001"));
    assert.ok(
      result.recommendations.some((rec) => rec.toLowerCase().includes("otp")),
    );
  });

  it("detects fake job offers with registration or onboarding fees", () => {
    const result = analyzeText({
      text: "Guaranteed job offer! Earn $450 per day working remotely with no interview required. Contact us on Telegram to pay a refundable registration fee to start your job.",
    });

    assert.ok(result.riskLevel === "HIGH" || result.riskLevel === "CRITICAL");
    assert.ok(result.matchedRules.includes("JOB-001"));
    assert.ok(result.matchedRules.includes("JOB-002"));
    assert.ok(
      result.recommendations.some((rec) => rec.toLowerCase().includes("recruitment")),
    );
  });

  it("detects lottery and advance-fee scams", () => {
    const result = analyzeText({
      text: "Congratulations! You have won $500,000 in our international lottery. Pay the processing fee today to claim your prize at http://bit.ly/claim-prize-now.",
    });

    assert.ok(result.riskLevel === "HIGH" || result.riskLevel === "CRITICAL");
    assert.ok(result.matchedRules.includes("FIN-001"));
    assert.ok(result.matchedRules.includes("FIN-004"));
    assert.ok(result.matchedRules.includes("LNK-001"));
  });

  it("detects bank impersonation paired with verification demands", () => {
    const result = analyzeText({
      text: "PayPal Security: Your account is scheduled to be locked. Click here to verify your bank account number: https://paypal-security-check.example.org/verify",
    });

    assert.ok(result.riskScore >= 60);
    assert.ok(result.matchedRules.includes("IMP-001"));
    assert.ok(result.matchedRules.includes("CRED-003"));
  });

  it("detects suspicious gift card or crypto payment requests", () => {
    const result = analyzeText({
      text: "IRS Tax Authority final warning: pay your fine immediately using gift cards or bitcoin to avoid an arrest warrant.",
    });

    assert.ok(result.riskLevel === "HIGH" || result.riskLevel === "CRITICAL");
    assert.ok(result.matchedRules.includes("FIN-003"));
    assert.ok(result.matchedRules.includes("IMP-002"));
  });

  it("detects IP-address URLs and shortened URLs", () => {
    const result = analyzeText({
      text: "Confirm your billing details at http://192.168.10.25/login or http://tinyurl.com/verify99",
    });

    assert.ok(result.matchedRules.includes("LNK-002"));
    assert.ok(result.matchedRules.includes("LNK-001"));
    assert.ok(result.matchedRules.includes("LNK-004"));
  });

  it("does not flag benign messages containing 'urgent' or 'bank'", () => {
    const result = analyzeText({
      text: "Hey, I have an urgent meeting near the bank at 3pm today. Let us grab coffee afterward.",
    });

    assert.equal(result.riskScore, 0);
    assert.equal(result.riskLevel, "LOW");
    assert.equal(result.classification, "LIKELY_SAFE");
    assert.equal(result.detectedIndicators.length, 0);
  });

  it("collapses duplicate evidence without double-counting scores", () => {
    const single = analyzeText({
      text: "Please share your OTP code right now.",
    });
    const duplicated = analyzeText({
      text: "Please share your OTP code right now. Please share your OTP code right now. Please share your OTP code right now.",
    });

    assert.equal(duplicated.riskScore, single.riskScore);
    assert.deepEqual(duplicated.matchedRules, single.matchedRules);
    assert.ok(duplicated.explanation.includes("duplicate match"));
  });

  it("enforces exact risk-level threshold boundaries", () => {
    assert.equal(resolveRiskBand(0).riskLevel, "LOW");
    assert.equal(resolveRiskBand(29).riskLevel, "LOW");
    assert.equal(resolveRiskBand(30).riskLevel, "MEDIUM");
    assert.equal(resolveRiskBand(59).riskLevel, "MEDIUM");
    assert.equal(resolveRiskBand(60).riskLevel, "HIGH");
    assert.equal(resolveRiskBand(79).riskLevel, "HIGH");
    assert.equal(resolveRiskBand(80).riskLevel, "CRITICAL");
    assert.equal(resolveRiskBand(100).riskLevel, "CRITICAL");
  });
});
