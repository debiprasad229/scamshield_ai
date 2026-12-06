import { z } from "zod";
import { APP_NAME } from "@scamshield/shared";

const clientEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().trim().optional().default(""),
  VITE_APP_NAME: z.string().trim().min(1).optional().default(APP_NAME),
  VITE_FIREBASE_API_KEY: z.string().trim().optional().default(""),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().trim().optional().default(""),
  VITE_FIREBASE_PROJECT_ID: z.string().trim().optional().default(""),
  VITE_FIREBASE_APP_ID: z.string().trim().optional().default(""),
});

const rawMetaEnv = (import.meta.env ?? {}) as Record<string, unknown>;

const parsed = clientEnvSchema.safeParse({
  VITE_API_BASE_URL: rawMetaEnv.VITE_API_BASE_URL,
  VITE_APP_NAME: rawMetaEnv.VITE_APP_NAME,
  VITE_FIREBASE_API_KEY: rawMetaEnv.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: rawMetaEnv.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: rawMetaEnv.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_APP_ID: rawMetaEnv.VITE_FIREBASE_APP_ID,
});

if (!parsed.success) {
  throw new Error(`Invalid frontend environment configuration: ${parsed.error.message}`);
}

export const clientEnv = parsed.data;
