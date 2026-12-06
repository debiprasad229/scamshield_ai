import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import express from "express";
import mongoose from "mongoose";
import type { ScamReportRecord } from "@scamshield/shared";
import { createAuthMiddleware, type FirebaseTokenVerifier, type UserProvisioningStore } from "../src/middleware/auth.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import { createRateLimitMiddleware } from "../src/middleware/rate-limit.js";
import { createReportsRouter } from "../src/modules/reports/reports.routes.js";
import {
  createReportsService,
  redactSensitiveReportText,
  type ReportStorageAdapter,
  type ReportStorageCreateInput,
} from "../src/modules/reports/reports.service.js";
import { AppError } from "../src/utils/app-error.js";

function createInMemoryReportStorage(): {
  storage: ReportStorageAdapter;
  records: ScamReportRecord[];
} {
  const records: ScamReportRecord[] = [];
  const usedRefs = new Set<string>();

  const storage: ReportStorageAdapter = {
    isConnected: () => true,
    async create(input: ReportStorageCreateInput): Promise<ScamReportRecord> {
      if (usedRefs.has(input.referenceId)) {
        const dupError = new Error("Duplicate key") as Error & { code: number };
        dupError.code = 11000;
        throw dupError;
      }
      usedRefs.add(input.referenceId);

      const now = new Date().toISOString();
      const record: ScamReportRecord = {
        id: new mongoose.Types.ObjectId().toString(),
        referenceId: input.referenceId,
        userId: input.userId,
        category: input.category,
        title: input.title,
        description: input.description,
        ...(input.suspiciousUrl ? { suspiciousUrl: input.suspiciousUrl } : {}),
        ...(input.channel ? { channel: input.channel } : {}),
        ...(input.encounteredAt ? { encounteredAt: input.encounteredAt.toISOString() } : {}),
        status: input.status,
        createdAt: now,
        updatedAt: now,
      };
      records.push(record);
      return record;
    },
    async list(params) {
      const filtered = records
        .filter((r) => {
          if (r.userId !== params.userId) return false;
          if (params.category && r.category !== params.category) return false;
          if (params.status && r.status !== params.status) return false;
          return true;
        })
        .sort((a, b) =>
          params.sortDirection === 1
            ? a.createdAt.localeCompare(b.createdAt)
            : b.createdAt.localeCompare(a.createdAt),
        );

      return {
        items: filtered.slice(params.skip, params.skip + params.limit),
        totalItems: filtered.length,
      };
    },
    async findOneByUserAndId(userId, reportId) {
      return records.find((r) => r.id === reportId && r.userId === userId) ?? null;
    },
    async deleteOneByUserAndId(userId, reportId) {
      const idx = records.findIndex((r) => r.id === reportId && r.userId === userId);
      if (idx === -1) return false;
      records.splice(idx, 1);
      return true;
    },
  };

  return { storage, records };
}

function createTestServer(options: { maxRequests?: number } = {}) {
  const { storage, records } = createInMemoryReportStorage();
  const service = createReportsService(storage);

  const verifier: FirebaseTokenVerifier = {
    async verifyIdToken(token: string) {
      if (token === "token-user-a") {
        return { uid: "uid-user-a", email: "a@example.com" };
      }
      if (token === "token-user-b") {
        return { uid: "uid-user-b", email: "b@example.com" };
      }
      throw new AppError({
        message: "Invalid or expired authentication token.",
        statusCode: 401,
        code: "INVALID_TOKEN",
      });
    },
  };

  const userStore: UserProvisioningStore = {
    async upsertFromFirebaseIdentity(identity) {
      const now = new Date().toISOString();
      return {
        id: `user-${identity.uid}`,
        firebaseUid: identity.uid,
        email: identity.email,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      };
    },
  };

  const authMiddleware = createAuthMiddleware({
    mode: "required",
    verifier,
    userStore,
  });

  const router = createReportsRouter({
    authMiddleware,
    service,
    createRateLimiter: createRateLimitMiddleware({
      windowMs: 60_000,
      maxRequests: options.maxRequests ?? 20,
    }),
  });

  const app = express();
  app.use(express.json());
  app.use("/api/v1/reports", router);
  app.use(errorHandler);

  return { app, records };
}

describe("Reports Backend Module Tests", () => {
  it("redacts common OTP, card, CVV, and password patterns before persistence", () => {
    const raw =
      "Caller asked for OTP: 482910, card 4111 2222 3333 4444, cvv 834, and password=MySecret99!";
    const redacted = redactSensitiveReportText(raw);

    assert.equal(redacted.includes("482910"), false);
    assert.equal(redacted.includes("4111 2222 3333 4444"), false);
    assert.equal(redacted.includes("834"), false);
    assert.equal(redacted.includes("MySecret99!"), false);
    assert.ok(redacted.includes("[REDACTED_CODE]"));
    assert.ok(redacted.includes("[REDACTED_CARD]"));
    assert.ok(redacted.includes("[REDACTED_CVV]"));
    assert.ok(redacted.includes("[REDACTED_SECRET]"));
  });

  it("retries referenceId generation on MongoDB duplicate-key (11000) collision", async () => {
    const { storage } = createInMemoryReportStorage();
    let calls = 0;
    const collidingGenerator = () => {
      calls += 1;
      // First two calls collide on the same ID; third succeeds with a fresh ID
      return calls <= 2 ? "SR-20261206-DUPLICATE" : "SR-20261206-UNIQUE03";
    };

    const service = createReportsService(storage, collidingGenerator);

    const first = await service.createReport("uid-1", {
      category: "phishing",
      title: "First phishing report",
      description: "Received a suspicious verification link via SMS.",
    });
    assert.equal(first.referenceId, "SR-20261206-DUPLICATE");

    const second = await service.createReport("uid-1", {
      category: "phishing",
      title: "Second phishing report",
      description: "Received another suspicious verification link via SMS.",
    });
    assert.equal(second.referenceId, "SR-20261206-UNIQUE03");
    assert.equal(calls, 3);
  });

  it("rejects unauthenticated and invalid-token requests with 401", async () => {
    const { app } = createTestServer();
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}/api/v1/reports`;

    try {
      const noAuthPost = await fetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "phishing",
          title: "Unauthenticated attempt",
          description: "Should fail with 401 status code.",
        }),
      });
      assert.equal(noAuthPost.status, 401);

      const badAuthList = await fetch(baseUrl, {
        headers: { Authorization: "Bearer invalid-token" },
      });
      assert.equal(badAuthList.status, 401);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("validates payloads, persists reports, enforces ownership (404), and permanently deletes", async () => {
    const { app, records } = createTestServer();
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}/api/v1/reports`;

    try {
      // Validation failures
      const badUrlRes = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer token-user-a",
        },
        body: JSON.stringify({
          category: "fake_website",
          title: "Bad URL protocol",
          description: "Attempted javascript URL submission.",
          suspiciousUrl: "javascript:alert(1)",
        }),
      });
      assert.equal(badUrlRes.status, 400);

      const extraFieldRes = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer token-user-a",
        },
        body: JSON.stringify({
          category: "phishing",
          title: "Spoofed userId attempt",
          description: "Client attempted to inject userId field.",
          userId: "uid-user-b",
        }),
      });
      assert.equal(extraFieldRes.status, 400);

      // Valid submission with OTP redaction check
      const createRes = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer token-user-a",
        },
        body: JSON.stringify({
          category: "otp_scam",
          title: "Caller asked for OTP 778899",
          description: "Fraudster requested OTP 778899 for KYC check.",
          suspiciousUrl: "https://example.com/kyc-fake",
          channel: "phone_call",
        }),
      });
      assert.equal(createRes.status, 201);
      const createdBody = (await createRes.json()) as { data: ScamReportRecord };
      assert.equal(createdBody.data.userId, "uid-user-a");
      assert.equal(createdBody.data.status, "submitted");
      assert.match(createdBody.data.referenceId, /^SR-\d{8}-[A-F0-9]{8}$/);
      assert.equal(createdBody.data.description.includes("778899"), false);
      assert.equal(records.length, 1);

      const reportId = createdBody.data.id;

      // Invalid ObjectId -> 400
      const invalidIdRes = await fetch(`${baseUrl}/not-an-object-id`, {
        headers: { Authorization: "Bearer token-user-a" },
      });
      assert.equal(invalidIdRes.status, 400);

      // Cross-user isolation -> empty list & 404 detail/delete
      const listB = await fetch(baseUrl, {
        headers: { Authorization: "Bearer token-user-b" },
      });
      assert.equal(listB.status, 200);
      const listBBody = (await listB.json()) as { data: { items: unknown[]; pagination: { totalItems: number } } };
      assert.equal(listBBody.data.pagination.totalItems, 0);

      const crossGet = await fetch(`${baseUrl}/${reportId}`, {
        headers: { Authorization: "Bearer token-user-b" },
      });
      assert.equal(crossGet.status, 404);

      const crossDelete = await fetch(`${baseUrl}/${reportId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer token-user-b" },
      });
      assert.equal(crossDelete.status, 404);

      // Owner list, get, and permanent delete
      const listA = await fetch(`${baseUrl}?page=1&limit=10&category=otp_scam`, {
        headers: { Authorization: "Bearer token-user-a" },
      });
      assert.equal(listA.status, 200);
      const listABody = (await listA.json()) as { data: { pagination: { totalItems: number } } };
      assert.equal(listABody.data.pagination.totalItems, 1);

      const ownGet = await fetch(`${baseUrl}/${reportId}`, {
        headers: { Authorization: "Bearer token-user-a" },
      });
      assert.equal(ownGet.status, 200);

      const ownDelete = await fetch(`${baseUrl}/${reportId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer token-user-a" },
      });
      assert.equal(ownDelete.status, 200);
      assert.equal(records.length, 0);

      const afterDeleteGet = await fetch(`${baseUrl}/${reportId}`, {
        headers: { Authorization: "Bearer token-user-a" },
      });
      assert.equal(afterDeleteGet.status, 404);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("enforces bounded pagination and submission rate limiting (429)", async () => {
    const { app } = createTestServer({ maxRequests: 2 });
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}/api/v1/reports`;

    try {
      const overLimit = await fetch(`${baseUrl}?limit=100`, {
        headers: { Authorization: "Bearer token-user-a" },
      });
      assert.equal(overLimit.status, 400);

      for (let i = 1; i <= 2; i += 1) {
        const ok = await fetch(baseUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer token-user-a",
          },
          body: JSON.stringify({
            category: "other",
            title: `Rate test report ${i}`,
            description: "Valid report description for rate limit test.",
          }),
        });
        assert.equal(ok.status, 201);
      }

      const limited = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer token-user-a",
        },
        body: JSON.stringify({
          category: "other",
          title: "Rate test report 3",
          description: "Valid report description that should be rate limited.",
        }),
      });
      assert.equal(limited.status, 429);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
