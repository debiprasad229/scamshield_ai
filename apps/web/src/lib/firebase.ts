import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type Unsubscribe,
  type User,
} from "firebase/auth";
import { clientEnv } from "@/config/env";

export const isFirebaseConfigured = Boolean(
  clientEnv.VITE_FIREBASE_API_KEY &&
    clientEnv.VITE_FIREBASE_AUTH_DOMAIN &&
    clientEnv.VITE_FIREBASE_PROJECT_ID &&
    clientEnv.VITE_FIREBASE_APP_ID,
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function getFirebaseAuthInstance(): Auth {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Firebase client environment variables (VITE_FIREBASE_*) are not configured.",
    );
  }

  if (!cachedApp) {
    cachedApp =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            apiKey: clientEnv.VITE_FIREBASE_API_KEY,
            authDomain: clientEnv.VITE_FIREBASE_AUTH_DOMAIN,
            projectId: clientEnv.VITE_FIREBASE_PROJECT_ID,
            appId: clientEnv.VITE_FIREBASE_APP_ID,
          });
  }

  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
    void setPersistence(cachedAuth, browserLocalPersistence).catch(() => undefined);
  }

  return cachedAuth;
}

export function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof Error && "code" in error) {
    const code = String(error.code);
    switch (code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Invalid email or password.";
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/weak-password":
        return "Password should be at least 6 characters.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/popup-closed-by-user":
        return "Google sign-in popup was closed before completing.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait and try again later.";
      default:
        return error.message;
    }
  }
  return error instanceof Error ? error.message : "Authentication failed.";
}

export function subscribeToAuthState(callback: (user: User | null) => void): Unsubscribe {
  if (!isFirebaseConfigured) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(getFirebaseAuthInstance(), callback);
}

export async function getCurrentIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured) {
    return null;
  }
  const auth = getFirebaseAuthInstance();
  const user = auth.currentUser;
  if (!user) {
    return null;
  }
  return user.getIdToken(forceRefresh);
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(getFirebaseAuthInstance(), email, password);
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(getFirebaseAuthInstance(), email, password);
  if (displayName?.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  return cred.user;
}

export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(getFirebaseAuthInstance(), provider);
  return cred.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuthInstance(), email);
}

export async function logoutUser(): Promise<void> {
  if (!isFirebaseConfigured) return;
  await signOut(getFirebaseAuthInstance());
}
