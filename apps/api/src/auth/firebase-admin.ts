import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export interface VerifiedFirebaseIdentity {
  readonly uid: string;
  readonly email: string;
  readonly displayName?: string;
  readonly photoURL?: string;
}

export interface FirebaseTokenVerifier {
  verifyIdToken(idToken: string): Promise<VerifiedFirebaseIdentity>;
}

function getOrInitializeFirebaseAdminApp(): App {
  const existing = getApps()[0];
  if (existing) {
    return existing;
  }

  if (env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    return initializeApp({
      credential: cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
      projectId: env.FIREBASE_PROJECT_ID,
    });
  }

  if (env.FIREBASE_PROJECT_ID) {
    return initializeApp({
      credential: applicationDefault(),
      projectId: env.FIREBASE_PROJECT_ID,
    });
  }

  throw new AppError({
    message: "Firebase Admin authentication is not configured on the server.",
    statusCode: 503,
    code: "AUTH_SERVICE_UNAVAILABLE",
  });
}

export const firebaseTokenVerifier: FirebaseTokenVerifier = {
  async verifyIdToken(idToken: string): Promise<VerifiedFirebaseIdentity> {
    const app = getOrInitializeFirebaseAdminApp();
    try {
      const decoded = await getAuth(app).verifyIdToken(idToken, true);
      return {
        uid: decoded.uid,
        email: decoded.email ?? `${decoded.uid}@firebase.local`,
        ...(typeof decoded.name === "string" && decoded.name ? { displayName: decoded.name } : {}),
        ...(typeof decoded.picture === "string" && decoded.picture ? { photoURL: decoded.picture } : {}),
      };
    } catch (error) {
      if (error instanceof Error && "code" in error) {
        const code = String(error.code);
        if (code === "auth/id-token-expired" || code === "auth/id-token-revoked") {
          throw new AppError({
            message: "Authentication token has expired or been revoked. Please sign in again.",
            statusCode: 401,
            code: "TOKEN_EXPIRED",
          });
        }
      }

      throw new AppError({
        message: "Invalid authentication token.",
        statusCode: 401,
        code: "INVALID_TOKEN",
      });
    }
  },
};
