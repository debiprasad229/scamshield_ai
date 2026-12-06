import assert from "node:assert/strict";
import { describe, it } from "node:test";
import mongoose from "mongoose";
import type { ScanDocument } from "../src/db/models/scan.model.js";
import {
  buildEmptyDashboardStats,
  computeDashboardStatsFromRows,
} from "../src/modules/dashboard/dashboard.service.js";

describe("Dashboard Statistics Aggregation Tests", () => {
  it("returns zeroed stats for users with no scans", () => {
    const empty = buildEmptyDashboardStats();
    assert.equal(empty.totalScans, 0);
    assert.equal(empty.threatsDetected, 0);
    assert.equal(empty.recentActivity.length, 0);
    assert.equal(empty.riskDistribution.length, 4);
    assert.equal(empty.scanTypeDistribution.length, 4);
  });

  it("computes accurate risk distribution, scan type distribution, and recent activity", () => {
    const mockRecent: ScanDocument[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        userId: "uid-1",
        scanType: "url",
        riskScore: 85,
        riskLevel: "CRITICAL",
        classification: "CRITICAL_THREAT",
        summary: "Lookalike bank domain",
        detectedIndicators: [],
        explanation: "Lookalike domain",
        recommendations: ["Do not open"],
        analysisMode: "hybrid",
        aiStatus: "completed",
        fallbackUsed: false,
        createdAt: new Date("2026-12-06T10:00:00Z"),
      },
    ];

    const stats = computeDashboardStatsFromRows({
      byRisk: [
        { _id: "LOW", count: 3 },
        { _id: "MEDIUM", count: 2 },
        { _id: "HIGH", count: 1 },
        { _id: "CRITICAL", count: 1 },
      ],
      byType: [
        { _id: "message", count: 3 },
        { _id: "url", count: 2 },
        { _id: "email", count: 1 },
        { _id: "image", count: 1 },
      ],
      recent: mockRecent,
    });

    assert.equal(stats.totalScans, 7);
    assert.equal(stats.threatsDetected, 4);
    assert.equal(stats.lowRiskScans, 3);
    assert.equal(stats.mediumRiskScans, 2);
    assert.equal(stats.highRiskScans, 1);
    assert.equal(stats.criticalRiskScans, 1);
    assert.equal(stats.recentActivity.length, 1);
    assert.equal(stats.recentActivity[0]?.scanType, "url");
  });
});
