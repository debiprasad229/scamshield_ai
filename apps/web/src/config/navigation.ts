import type { LucideIcon } from "lucide-react";
import {
  BookOpenCheck,
  FileWarning,
  History,
  Image,
  LayoutDashboard,
  Link2,
  Mail,
  MessageSquareWarning,
  Settings,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  group: "Operations" | "Detection Channels" | "Intelligence & Defense" | "System";
  description: string;
}

export const APP_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    group: "Operations",
    description: "Platform health, module readiness, and system telemetry.",
  },
  {
    label: "Message Scanner",
    path: "/scanner/message",
    icon: MessageSquareWarning,
    group: "Detection Channels",
    description: "SMS, chat, and direct-message social engineering inspection.",
  },
  {
    label: "URL Scanner",
    path: "/scanner/url",
    icon: Link2,
    group: "Detection Channels",
    description: "Phishing link, domain spoofing, and redirect verification.",
  },
  {
    label: "Email Analyzer",
    path: "/scanner/email",
    icon: Mail,
    group: "Detection Channels",
    description: "Email content, header anomaly, and impersonation detection.",
  },
  {
    label: "Screenshot Analyzer",
    path: "/scanner/screenshot",
    icon: Image,
    group: "Detection Channels",
    description: "Multimodal visual analysis for scam UIs and QR codes.",
  },
  {
    label: "Scan History",
    path: "/history",
    icon: History,
    group: "Intelligence & Defense",
    description: "Audit log of previously evaluated digital artifacts.",
  },
  {
    label: "Prevention Center",
    path: "/prevention",
    icon: BookOpenCheck,
    group: "Intelligence & Defense",
    description: "Actionable defensive playbooks and scam pattern guides.",
  },
  {
    label: "Scam Reports",
    path: "/reports",
    icon: FileWarning,
    group: "Intelligence & Defense",
    description: "Log suspicious incidents and manage your personal report history.",
  },
  {
    label: "Settings",
    path: "/settings",
    icon: Settings,
    group: "System",
    description: "API connectivity, shell preferences, and security profile.",
  },
] as const;

export const NAV_GROUPS: readonly NavItem["group"][] = [
  "Operations",
  "Detection Channels",
  "Intelligence & Defense",
  "System",
] as const;
