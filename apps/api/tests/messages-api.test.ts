import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import { detectionResultSchema } from "@scamshield/shared";
import { createApp } from "../src/app.js";

describe("Messages Analyze API Integration Tests", () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });

  it("POST /api/v1/messages/analyze returns validated hybrid/fallback result", async () => {
    const res = await fetch(`${baseUrl}/api/v1/messages/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: "+1-800-555-0144",
        text: "URGENT: Your Chase account will be suspended in 12 hours. Reply with your OTP code and verify at https://chase-verify.example.net/login",
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as { success: boolean; data: unknown };
    assert.equal(body.success, true);

    const parsed = detectionResultSchema.safeParse(body.data);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.scanType, "message");
      assert.ok(parsed.data.riskScore >= 60);
      assert.ok(parsed.data.detectedIndicators.length >= 2);
      // In test environment without GEMINI_API_KEY, deterministic fallback is clearly flagged
      if (!process.env.GEMINI_API_KEY) {
        assert.equal(parsed.data.fallbackUsed, true);
        assert.equal(parsed.data.analysisMode, "deterministic_fallback");
      }
    }
  });

  it("POST /api/v1/messages/analyze rejects empty and oversized text with 400", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/v1/messages/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "   " }),
    });
    assert.equal(emptyRes.status, 400);

    const oversizedRes = await fetch(`${baseUrl}/api/v1/messages/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "a".repeat(4001) }),
    });
    assert.equal(oversizedRes.status, 400);
  });

  it("GET /api/v1/messages/status remains intact", async () => {
    const res = await fetch(`${baseUrl}/api/v1/messages/status`);
    assert.equal(res.status, 200);
  });
});
