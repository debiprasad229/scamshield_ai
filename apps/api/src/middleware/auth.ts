import type { NextFunction, Response } from "express";
import {
  firebaseTokenVerifier,
  type FirebaseTokenVerifier,
  type VerifiedFirebaseIdentity,
} from "../auth/firebase-admin.js";
import { isDatabaseConnected } from "../db/connection.js";
import { usersService, type UserProvisioningStore } from "../modules/users/users.service.js";
import { AppError } from "../utils/app-error.js";
import type { RequestWithId } from "./request-logger.js";

export interface AuthenticatedRequest extends RequestWithId {
  authUser?: VerifiedFirebaseIdentity;
}

function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) {
    return null;
  }
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  return match?.[1]?.trim() || null;
}

export function createAuthMiddleware(options: {
  required: boolean;
  verifier?: FirebaseTokenVerifier;
  userStore?: UserProvisioningStore;
  provisionUser?: boolean;
}) {
  const verifier = options.verifier ?? firebaseTokenVerifier;
  const userStore = options.userStore ?? usersService;
  const shouldProvision = options.provisionUser ?? true;

  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const token = extractBearerToken(req.header("authorization"));

      if (!token) {
        if (options.required) {
          throw new AppError({
            message: "Authentication required. Provide a valid Bearer token.",
            statusCode: 401,
            code: "AUTH_REQUIRED",
          });
        }
        next();
        return;
      }

      const verified = await verifier.verifyIdToken(token);
      req.authUser = verified;

      if (shouldProvision && isDatabaseConnected()) {
        await userStore.upsertFromFirebaseIdentity(verified);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const requireAuth = createAuthMiddleware({ required: true });
export const optionalAuth = createAuthMiddleware({ required: false });
