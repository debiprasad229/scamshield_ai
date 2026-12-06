import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import type { AddressInfo } from "node:net";
import type { UserProfile } from "@scamshield/shared";
import {
  firebaseTokenVerifier,
  type FirebaseTokenVerifier,
  type VerifiedFirebaseIdentity,
} from "../src/auth/firebase-admin.js";
import { createAuthMiddleware } from "../src/middleware/auth.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import type { UserProvisioningStore } from "../src/modules/users/users.service.js";
import { AppError } from "../src/utils/app-error.js";

function createInMemoryUserStore(): {
  store: UserProvisioningStore;
  records: Map<string, UserProfile>;
} {
  const records = new Map<string, UserProfile>();
  const store: UserProvisioningStore = {
    async upsertFromFirebaseIdentity(identity) {
      const now = new Date().toISOString();
      const existing = records.get(identity.uid);
      const profile: UserProfile = {
        id: existing?.id ?? `user-${records.size + 1}`,
        firebaseUid: identity.uid,
        email: identity.email,
        ...(identity.displayName ? { displayName: identity.displayName } : {}),
        ...(identity.photoURL ? { photoURL: identity.photoURL } : {}),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        lastLoginAt: now,
      };
      records.set(identity.uid, profile);
      return profile;
    },
    async findByFirebaseUid(uid) {
      return records.get(uid) ?? null;
    },
  };
  return { store, records };
}

describe("Firebase Auth Middleware & User Provisioning Tests", () => {
  it("accepts valid token, rejects missing, invalid, and expired tokens", async () => {
    const mockVerifier: FirebaseTokenVerifier = {
      async verifyIdToken(token: string): Promise<VerifiedFirebaseIdentity> {
        if (token === "valid-token") {
          return { uid: "uid-123", email: "alice@example.com", displayName: "Alice" };
        }
        if (token === "expired-token") {
          throw new AppError({
            message: "Authentication token has expired.",
            statusCode: 401,
            code: "TOKEN_EXPIRED",
          });
        }
        throw new AppError({
          message: "Invalid authentication token.",
          statusCode: 401,
          code: "INVALID_TOKEN",
        });
      },
    };

    const { store } = createInMemoryUserStore();
    const app = express();
    app.use(express.json());
    app.get(
      "/protected",
      createAuthMiddleware({ required: true, verifier: mockVerifier, userStore: store }),
      (req, res) => {
        const authReq = req as typeof req & { authUser?: VerifiedFirebaseIdentity };
        res.json({ uid: authReq.authUser?.uid });
      },
    );
    app.use(errorHandler);

    const server = app.listen(0);
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const missingRes = await fetch(`${baseUrl}/protected`);
      assert.equal(missingRes.status, 401);

      const invalidRes = await fetch(`${baseUrl}/protected`, {
        headers: { Authorization: "Bearer bad-token" },
      });
      assert.equal(invalidRes.status, 401);

      const expiredRes = await fetch(`${baseUrl}/protected`, {
        headers: { Authorization: "Bearer expired-token" },
      });
      assert.equal(expiredRes.status, 401);
      const expiredJson = (await expiredRes.json()) as { code: string };
      assert.equal(expiredJson.code, "TOKEN_EXPIRED");

      const validRes = await fetch(`${baseUrl}/protected`, {
        headers: { Authorization: "Bearer valid-token" },
      });
      assert.equal(validRes.status, 200);
      const validJson = (await validRes.json()) as { uid: string };
      assert.equal(validJson.uid, "uid-123");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("provisions user idempotently without creating duplicates on repeated logins", async () => {
    const { store, records } = createInMemoryUserStore();
    const identity: VerifiedFirebaseIdentity = {
      uid: "uid-repeat",
      email: "bob@example.com",
      displayName: "Bob",
    };

    const first = await store.upsertFromFirebaseIdentity(identity);
    const second = await store.upsertFromFirebaseIdentity({
      ...identity,
      displayName: "Bob Updated",
    });

    assert.equal(records.size, 1);
    assert.equal(first.id, second.id);
    assert.equal(second.displayName, "Bob Updated");
  });

  it("rejects verification cleanly when Firebase Admin is not configured", async () => {
    if (!process.env.FIREBASE_PROJECT_ID) {
      await assert.rejects(
        () => firebaseTokenVerifier.verifyIdToken("any-token"),
        /not configured/,
      );
    }
  });
});
