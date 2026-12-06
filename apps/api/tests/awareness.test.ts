import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { AWARENESS_CATEGORIES, type AwarenessGuide } from "@scamshield/shared";
import { createApp } from "../src/app.js";

describe("Awareness API Tests", () => {
  let baseUrl = "";
  let server: ReturnType<ReturnType<typeof createApp>["listen"]>;

  before(async () => {
    const app = createApp();
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as AddressInfo).port;
    baseUrl = `http://127.0.0.1:${port}/api/v1/awareness`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("returns all 7 required scam category guides without authentication", async () => {
    const res = await fetch(`${baseUrl}/guides`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      success: boolean;
      data: { guides: AwarenessGuide[]; total: number };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.total, 7);
    assert.deepEqual(
      body.data.guides.map((g) => g.category),
      [...AWARENESS_CATEGORIES],
    );

    for (const guide of body.data.guides) {
      assert.ok(guide.warningSigns.length >= 3);
      assert.ok(guide.attackerTechniques.length >= 2);
      assert.ok(guide.preventionSteps.length >= 3);
      assert.ok(guide.recoverySteps.length >= 3);
    }
  });

  it("supports exact category filtering and safe substring search", async () => {
    const categoryRes = await fetch(`${baseUrl}/guides?category=upi_payment_fraud`);
    assert.equal(categoryRes.status, 200);
    const categoryBody = (await categoryRes.json()) as {
      data: { guides: AwarenessGuide[]; total: number };
    };
    assert.equal(categoryBody.data.total, 1);
    assert.equal(categoryBody.data.guides[0]?.category, "upi_payment_fraud");

    const regexCharsRes = await fetch(
      `${baseUrl}/guides?q=${encodeURIComponent(".*+?^${}()|[]\\")}`,
    );
    assert.equal(regexCharsRes.status, 200);
    const regexCharsBody = (await regexCharsRes.json()) as {
      data: { guides: AwarenessGuide[]; total: number };
    };
    assert.equal(regexCharsBody.data.total, 0);
  });

  it("retrieves a single guide by slug and returns 404 for unknown slugs", async () => {
    const okRes = await fetch(`${baseUrl}/guides/otp-and-verification-code-theft`);
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as { data: AwarenessGuide };
    assert.equal(okBody.data.category, "otp_scams");

    const notFoundRes = await fetch(`${baseUrl}/guides/nonexistent-guide-slug`);
    assert.equal(notFoundRes.status, 404);
  });
});
