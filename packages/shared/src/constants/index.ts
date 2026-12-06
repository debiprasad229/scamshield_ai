export const APP_NAME = "ScamShield AI" as const;
export const APP_TAGLINE = "Detect. Explain. Prevent." as const;

export const API_VERSION = "v1" as const;
export const API_BASE_PATH = `/api/${API_VERSION}` as const;

export const SCAN_CHANNELS = ["message", "url", "email", "screenshot"] as const;
export type ScanChannel = (typeof SCAN_CHANNELS)[number];

export const RISK_LEVELS = ["safe", "low", "medium", "high", "critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const API_MODULE_KEYS = [
  "auth",
  "users",
  "messages",
  "urls",
  "emails",
  "images",
  "scans",
  "reports",
  "awareness",
] as const;

export type ApiModuleKey = (typeof API_MODULE_KEYS)[number];

export interface ApiModuleDescriptor {
  readonly key: ApiModuleKey;
  readonly name: string;
  readonly routePrefix: string;
  readonly description: string;
  readonly targetPhase: number;
}

export const API_MODULES: readonly ApiModuleDescriptor[] = [
  {
    key: "auth",
    name: "Authentication",
    routePrefix: "/auth",
    description: "Firebase token verification and session identity endpoints.",
    targetPhase: 2,
  },
  {
    key: "users",
    name: "Users",
    routePrefix: "/users",
    description: "User profile, preferences, and account security settings.",
    targetPhase: 2,
  },
  {
    key: "messages",
    name: "Messages",
    routePrefix: "/messages",
    description: "SMS, chat, and direct-message scam detection workflows.",
    targetPhase: 3,
  },
  {
    key: "urls",
    name: "URLs",
    routePrefix: "/urls",
    description: "Phishing link, domain reputation, and redirect inspection.",
    targetPhase: 3,
  },
  {
    key: "emails",
    name: "Emails",
    routePrefix: "/emails",
    description: "Email header, sender spoofing, and social-engineering analysis.",
    targetPhase: 3,
  },
  {
    key: "images",
    name: "Images",
    routePrefix: "/images",
    description: "Screenshot multimodal analysis for fraudulent UIs and QR codes.",
    targetPhase: 3,
  },
  {
    key: "scans",
    name: "Scans",
    routePrefix: "/scans",
    description: "Unified scan history, status tracking, and metadata retrieval.",
    targetPhase: 4,
  },
  {
    key: "reports",
    name: "Reports",
    routePrefix: "/reports",
    description: "Structured threat explanations, analytics, and community reports.",
    targetPhase: 4,
  },
  {
    key: "awareness",
    name: "Awareness",
    routePrefix: "/awareness",
    description: "Scam prevention advisories, playbooks, and educational guides.",
    targetPhase: 5,
  },
] as const;
