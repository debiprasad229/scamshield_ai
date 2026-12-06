import dotenv from "dotenv";
import { z } from "zod";
import { API_BASE_PATH } from "@scamshield/shared";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z
    .string()
    .trim()
    .min(1)
    .startsWith("/")
    .default(API_BASE_PATH),
  CORS_ORIGIN: z.string().trim().min(1).default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["silent", "error", "warn", "info", "debug"]).default("info"),

  // Gemini AI Configuration (server-side only)
  GEMINI_API_KEY: z.string().trim().min(1).optional(),
  GEMINI_MODEL: z.string().trim().min(1).default("gemini-2.5-flash"),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(12000),

  // Optional URL Reputation Provider (server-side only)
  SAFE_BROWSING_API_KEY: z.string().trim().min(1).optional(),
  SAFE_BROWSING_TIMEOUT_MS: z.coerce.number().int().min(1000).max(15000).default(5000),

  // Screenshot Upload & OCR Configuration
  MAX_IMAGE_UPLOAD_BYTES: z.coerce.number().int().min(1024).max(20971520).default(5242880),
  OCR_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),

  // API Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3600000).default(60000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(1).max(1000).default(30),

  // Future-phase integration variables (optional until later phases)
  MONGODB_URI: z.string().trim().min(1).optional(),
  FIREBASE_PROJECT_ID: z.string().trim().min(1).optional(),
  FIREBASE_CLIENT_EMAIL: z.string().email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().min(1).optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const formattedErrors = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid API environment configuration: ${formattedErrors}`);
}

export const env = parsedEnv.data;

export function getAllowedOrigins(): string[] {
  return env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
