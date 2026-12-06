import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import { detectionResultSchema } from "@scamshield/shared";
import { createApp } from "../src/app.js";

describe("Detection API Integration Tests", () => {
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

  it("GET /api/v1/health continues to return Phase 1 health contract", async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.status, 200);
    const json = (await res.json()) as { success: boolean; message: string };
    assert.deepEqual(json, {
      success: true,
      message: "ScamShield AI API is running",
    });
  });

  it("POST /api/v1/detection/analyze returns validated detection result for scam text", async () => {
    const res = await fetch(`${baseUrl}/api/v1/detection/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "URGENT: Your Chase account will be suspended in 12 hours. Share your OTP and verify at https://chase-verify.example.net/login",
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as { success: boolean; data: unknown };
    assert.equal(body.success, true);

    const parsed = detectionResultSchema.safeParse(body.data);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.ok(parsed.data.riskScore >= 60);
      assert.ok(parsed.data.riskLevel === "HIGH" || parsed.data.riskLevel === "CRITICAL");
      assert.ok(parsed.data.detectedIndicators.length >= 3);
      assert.ok(parsed.data.recommendations.length >= 1);
    }
  });

  it("POST /api/v1/detection/analyze rejects empty and invalid inputs with 400", async () => {
    const emptyRes = await fetch(`${baseUrl}/api/v1/detection/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "   " }),
    });
    assert.equal(emptyRes.status, 400);
    const emptyJson = (await emptyRes.json()) as { success: boolean; code: string };
    assert.equal(emptyJson.success, false);
    assert.equal(emptyJson.code, "VALIDATION_ERROR");

    const missingRes = await fetch(`${baseUrl}/api/v1/detection/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 400);
  });
});
