import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import { urlAnalysisResultSchema } from "@scamshield/shared";
import { createApp } from "../src/app.js";

describe("URLs Analyze API Integration Tests", () => {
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

  it("POST /api/v1/urls/analyze returns validated URL analysis result", async () => {
    const res = await fetch(`${baseUrl}/api/v1/urls/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: "https://secure-verify-chase-alerts.example.net/login?session=secret-token",
      }),
    });

    assert.equal(res.status, 200);
    const body = (await res.json()) as { success: boolean; data: unknown };
    assert.equal(body.success, true);

    const parsed = urlAnalysisResultSchema.safeParse(body.data);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.scanType, "url");
      assert.ok(parsed.data.riskScore >= 80);
      assert.equal(parsed.data.urlInfo.redactedUrl.includes("secret-token"), false);
      assert.equal(parsed.data.urlInfo.redactedUrl.includes("session=***"), true);
    }
  });

  it("POST /api/v1/urls/analyze rejects SSRF targets, unsupported schemes, and empty input with 400", async () => {
    const ssrfRes = await fetch(`${baseUrl}/api/v1/urls/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "http://169.254.169.254/latest/meta-data/" }),
    });
    assert.equal(ssrfRes.status, 400);
    const ssrfJson = (await ssrfRes.json()) as { code: string };
    assert.equal(ssrfJson.code, "SSRF_BLOCKED_TARGET");

    const schemeRes = await fetch(`${baseUrl}/api/v1/urls/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "javascript:alert(1)" }),
    });
    assert.equal(schemeRes.status, 400);

    const emptyRes = await fetch(`${baseUrl}/api/v1/urls/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "  " }),
    });
    assert.equal(emptyRes.status, 400);
  });

  it("GET /api/v1/urls/status remains intact", async () => {
    const res = await fetch(`${baseUrl}/api/v1/urls/status`);
    assert.equal(res.status, 200);
  });
});
