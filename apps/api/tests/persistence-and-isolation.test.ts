import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DetectionResult } from "@scamshield/shared";
import { analyzeText } from "../src/detection/risk-engine.js";
import {
  attachPersistenceMetadata,
  type ScanPersistenceStore,
} from "../src/modules/scans/scans.service.js";
import { AppError } from "../src/utils/app-error.js";

function createMockScanStore(): {
  store: ScanPersistenceStore;
  savedDocs: Array<{ id: string; userId: string; scanType: string; rawStored: Record<string, unknown> }>;
} {
  const savedDocs: Array<{
    id: string;
    userId: string;
    scanType: string;
    rawStored: Record<string, unknown>;
  }> = [];

  const store: ScanPersistenceStore = {
    async saveScan(params) {
      const id = `scan-${savedDocs.length + 1}`;
      savedDocs.push({
        id,
        userId: params.userId,
        scanType: params.scanType,
        rawStored: {
          userId: params.userId,
          scanType: params.scanType,
          riskScore: params.result.riskScore,
          riskLevel: params.result.riskLevel,
          summary: params.result.summary,
        },
      });
      return { scanId: id, persisted: true };
    },
    async listUserScans(userId) {
      const items = savedDocs
        .filter((d) => d.userId === userId)
        .map((d) => ({
          id: d.id,
          userId: d.userId,
          scanType: d.scanType as "message" | "url" | "email" | "image",
          riskScore: 70,
          riskLevel: "HIGH" as const,
          classification: "HIGH_RISK_SCAM" as const,
          summary: "Summary",
          detectedIndicators: [],
          explanation: "Explanation",
          recommendations: [],
          analysisMode: "deterministic_fallback" as const,
          aiStatus: "unavailable" as const,
          fallbackUsed: true,
          createdAt: new Date().toISOString(),
        }));
      return {
        items,
        pagination: {
          page: 1,
          limit: 20,
          totalItems: items.length,
          totalPages: items.length ? 1 : 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
      };
    },
    async getUserScanById(userId, scanId) {
      const doc = savedDocs.find((d) => d.id === scanId && d.userId === userId);
      if (!doc) {
        throw new AppError({ message: "Scan record not found.", statusCode: 404, code: "SCAN_NOT_FOUND" });
      }
      return {
        id: doc.id,
        userId: doc.userId,
        scanType: doc.scanType as "message" | "url" | "email" | "image",
        riskScore: 70,
        riskLevel: "HIGH",
        classification: "HIGH_RISK_SCAM",
        summary: "Summary",
        detectedIndicators: [],
        explanation: "Explanation",
        recommendations: [],
        analysisMode: "deterministic_fallback",
        aiStatus: "unavailable",
        fallbackUsed: true,
        createdAt: new Date().toISOString(),
      };
    },
    async deleteUserScanById(userId, scanId) {
      const idx = savedDocs.findIndex((d) => d.id === scanId && d.userId === userId);
      if (idx === -1) {
        throw new AppError({ message: "Scan record not found.", statusCode: 404, code: "SCAN_NOT_FOUND" });
      }
      savedDocs.splice(idx, 1);
      return { deletedId: scanId };
    },
  };

  return { store, savedDocs };
}

describe("Persistence, Privacy & Ownership Isolation Tests", () => {
  it("saves message, url, email, and image scans without storing raw sensitive inputs", async () => {
    const { store, savedDocs } = createMockScanStore();
    const secretOtp = "OTP-994821-RAW-BODY";
    const baseResult: DetectionResult = analyzeText({
      text: `Share your ${secretOtp} immediately.`,
      scanType: "message",
    });

    for (const scanType of ["message", "url", "email", "image"] as const) {
      const persisted = await attachPersistenceMetadata({
        userId: "user-a",
        scanType,
        result: { ...baseResult, scanType },
        store,
      });
      assert.equal(persisted.persisted, true);
      assert.ok(persisted.scanId);
    }

    assert.equal(savedDocs.length, 4);
    for (const doc of savedDocs) {
      const serialized = JSON.stringify(doc.rawStored);
      assert.equal(serialized.includes(secretOtp), false);
    }
  });

  it("does not persist guest scans and handles database outage honestly", async () => {
    const baseResult = analyzeText({ text: "Share your OTP now." });
    const guestResult = await attachPersistenceMetadata({
      userId: undefined,
      scanType: "message",
      result: baseResult,
    });
    assert.equal(guestResult.persisted, false);
    assert.equal(guestResult.scanId, undefined);

    const failingStore: ScanPersistenceStore = {
      async saveScan() {
        return { persisted: false };
      },
      async listUserScans() {
        throw new AppError({ message: "DB down", statusCode: 503, code: "DATABASE_UNAVAILABLE" });
      },
      async getUserScanById() {
        throw new AppError({ message: "DB down", statusCode: 503, code: "DATABASE_UNAVAILABLE" });
      },
      async deleteUserScanById() {
        throw new AppError({ message: "DB down", statusCode: 503, code: "DATABASE_UNAVAILABLE" });
      },
    };

    const outageResult = await attachPersistenceMetadata({
      userId: "user-a",
      scanType: "message",
      result: baseResult,
      store: failingStore,
    });
    assert.equal(outageResult.persisted, false);
  });

  it("enforces strict user ownership on read, list, and delete operations", async () => {
    const { store } = createMockScanStore();
    const res = analyzeText({ text: "Share your OTP now." });

    const savedA = await attachPersistenceMetadata({
      userId: "user-a",
      scanType: "message",
      result: res,
      store,
    });

    // User A can read own scan
    const own = await store.getUserScanById("user-a", savedA.scanId!);
    assert.equal(own.userId, "user-a");

    // User B cannot see User A's scan in history, cannot read by ID, and cannot delete it
    const historyB = await store.listUserScans("user-b", { page: 1, limit: 20, sortOrder: "desc" });
    assert.equal(historyB.items.length, 0);

    await assert.rejects(
      () => store.getUserScanById("user-b", savedA.scanId!),
      /not found/i,
    );

    await assert.rejects(
      () => store.deleteUserScanById("user-b", savedA.scanId!),
      /not found/i,
    );

    // User A can delete own scan
    const deleted = await store.deleteUserScanById("user-a", savedA.scanId!);
    assert.equal(deleted.deletedId, savedA.scanId);
  });
});
