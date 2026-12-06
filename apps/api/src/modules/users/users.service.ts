import type { UserProfile } from "@scamshield/shared";
import type { VerifiedFirebaseIdentity } from "../../auth/firebase-admin.js";
import { isDatabaseConnected } from "../../db/connection.js";
import { UserModel, type UserDocument } from "../../db/models/user.model.js";
import { AppError } from "../../utils/app-error.js";

function mapUserDocument(doc: UserDocument): UserProfile {
  return {
    id: doc._id.toString(),
    firebaseUid: doc.firebaseUid,
    email: doc.email,
    ...(doc.displayName ? { displayName: doc.displayName } : {}),
    ...(doc.photoURL ? { photoURL: doc.photoURL } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    lastLoginAt: doc.lastLoginAt.toISOString(),
  };
}

export interface UserProvisioningStore {
  upsertFromFirebaseIdentity(identity: VerifiedFirebaseIdentity): Promise<UserProfile>;
  findByFirebaseUid(uid: string): Promise<UserProfile | null>;
}

export const usersService: UserProvisioningStore = {
  /**
   * Concurrency-safe user provisioning keyed strictly by verified firebaseUid.
   * Uses atomic findOneAndUpdate + upsert so concurrent first requests never
   * create duplicates or overwrite another user's record.
   */
  async upsertFromFirebaseIdentity(identity: VerifiedFirebaseIdentity): Promise<UserProfile> {
    if (!isDatabaseConnected()) {
      throw new AppError({
        message: "Database connection is unavailable.",
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
      });
    }

    const now = new Date();
    const setFields: Record<string, unknown> = {
      email: identity.email.toLowerCase(),
      lastLoginAt: now,
    };

    if (identity.displayName !== undefined) {
      setFields.displayName = identity.displayName;
    }
    if (identity.photoURL !== undefined) {
      setFields.photoURL = identity.photoURL;
    }

    const doc = await UserModel.findOneAndUpdate(
      { firebaseUid: identity.uid },
      {
        $set: setFields,
        $setOnInsert: {
          firebaseUid: identity.uid,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    ).exec();

    if (!doc) {
      throw new AppError({
        message: "Failed to provision user record.",
        statusCode: 500,
        code: "USER_PROVISIONING_FAILED",
      });
    }

    return mapUserDocument(doc);
  },

  async findByFirebaseUid(uid: string): Promise<UserProfile | null> {
    if (!isDatabaseConnected()) {
      return null;
    }

    const doc = await UserModel.findOne({ firebaseUid: uid }).exec();
    return doc ? mapUserDocument(doc) : null;
  },
};
