import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AWARENESS_CATEGORIES,
  REPORT_CATEGORIES,
  REPORT_STATUSES,
  awarenessGuideQuerySchema,
  awarenessGuideSchema,
  createScamReportRequestSchema,
  scamReportListQuerySchema,
  scamReportRecordSchema,
} from "../src/index.js";

describe("Phase 8 Shared Schemas & Constants", () => {
  it("exports expected awareness and report enum constants", () => {
    assert.deepEqual(AWARENESS_CATEGORIES, [
      "phishing",
      "upi_payment_fraud",
      "job_scams",
      "investment_scams",
      "impersonation",
      "otp_scams",
      "fake_websites",
    ]);
    assert.deepEqual(REPORT_CATEGORIES, [
      "phishing",
      "payment_fraud",
      "job_fraud",
      "impersonation",
      "investment_fraud",
      "otp_scam",
      "fake_website",
      "other",
    ]);
    assert.deepEqual(REPORT_STATUSES, ["submitted", "under_review"]);
  });

  it("validates awareness guide and rejects unexpected fields", () => {
    const validGuide = awarenessGuideSchema.safeParse({
      id: "guide-phishing",
      slug: "phishing-links-and-spoofing",
      category: "phishing",
      categoryLabel: "Phishing",
      title: "Recognizing Phishing Messages and Spoofed Portals",
      severity: "high",
      threatOverview: "Attackers imitate trusted brands to steal credentials.",
      warningSigns: ["Urgent deadline or account suspension threat"],
      attackerTechniques: ["Lookalike domain registration"],
      preventionSteps: ["Verify links directly via official bookmarks"],
      recoverySteps: ["Change affected passwords immediately"],
      relatedScannerPath: "/scanner/message",
    });
    assert.equal(validGuide.success, true);

    const invalidQuery = awarenessGuideQuerySchema.safeParse({
      category: "phishing",
      $where: "1===1",
    });
    assert.equal(invalidQuery.success, false);
  });

  it("enforces report creation bounds, HTTP/HTTPS URLs, and strict field rejection", () => {
    const valid = createScamReportRequestSchema.safeParse({
      category: "phishing",
      title: "Fake bank verification link",
      description: "Received a message claiming my account is locked with a spoofed link.",
      suspiciousUrl: "https://example.com/verify",
      channel: "sms",
    });
    assert.equal(valid.success, true);

    const emptyUrlNormalized = createScamReportRequestSchema.safeParse({
      category: "payment_fraud",
      title: "Suspicious UPI collect request",
      description: "Caller asked me to approve a collect request to receive a refund.",
      suspiciousUrl: "   ",
    });
    assert.equal(emptyUrlNormalized.success, true);
    if (emptyUrlNormalized.success) {
      assert.equal(emptyUrlNormalized.data.suspiciousUrl, undefined);
    }

    const shortTitle = createScamReportRequestSchema.safeParse({
      category: "phishing",
      title: "Hi",
      description: "Long enough description for validation.",
    });
    assert.equal(shortTitle.success, false);

    const longTitle = createScamReportRequestSchema.safeParse({
      category: "phishing",
      title: "A".repeat(121),
      description: "Long enough description for validation.",
    });
    assert.equal(longTitle.success, false);

    const shortDesc = createScamReportRequestSchema.safeParse({
      category: "phishing",
      title: "Valid title",
      description: "Too short",
    });
    assert.equal(shortDesc.success, false);

    const longDesc = createScamReportRequestSchema.safeParse({
      category: "phishing",
      title: "Valid title",
      description: "B".repeat(2001),
    });
    assert.equal(longDesc.success, false);

    const badProtocol = createScamReportRequestSchema.safeParse({
      category: "fake_website",
      title: "Malicious javascript link",
      description: "Link attempted to execute script protocol.",
      suspiciousUrl: "javascript:alert(1)",
    });
    assert.equal(badProtocol.success, false);

    const longUrl = createScamReportRequestSchema.safeParse({
      category: "fake_website",
      title: "Overly long URL",
      description: "URL exceeds the 500-character validation cap.",
      suspiciousUrl: `https://example.com/${"a".repeat(490)}`,
    });
    assert.equal(longUrl.success, false);

    const extraField = createScamReportRequestSchema.safeParse({
      category: "phishing",
      title: "Injected ownership attempt",
      description: "Attempted to supply userId from client payload.",
      userId: "attacker-uid",
    });
    assert.equal(extraField.success, false);
  });

  it("enforces bounded report list query defaults and strict record statuses", () => {
    const defaults = scamReportListQuerySchema.parse({});
    assert.equal(defaults.page, 1);
    assert.equal(defaults.limit, 10);
    assert.equal(defaults.sortOrder, "desc");

    const overLimit = scamReportListQuerySchema.safeParse({ limit: 51 });
    assert.equal(overLimit.success, false);

    const zeroPage = scamReportListQuerySchema.safeParse({ page: 0 });
    assert.equal(zeroPage.success, false);

    const archivedRejected = scamReportRecordSchema.safeParse({
      id: "675300000000000000000001",
      referenceId: "SR-20261206-ABCDEF",
      userId: "uid-1",
      category: "phishing",
      title: "Phishing SMS",
      description: "Suspicious verification link received via SMS.",
      status: "archived",
      createdAt: "2026-12-06T10:00:00.000Z",
      updatedAt: "2026-12-06T10:00:00.000Z",
    });
    assert.equal(archivedRejected.success, false);
  });
});
