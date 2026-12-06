import type { ScanChannel } from "@scamshield/shared";
import type { LucideIcon } from "lucide-react";
import { Image, Link2, Mail, MessageSquareWarning } from "lucide-react";

export interface ChannelDisplayMeta {
  readonly label: string;
  readonly shortLabel: string;
  readonly route: string;
  readonly icon: LucideIcon;
}

export const CHANNEL_META: Record<ScanChannel, ChannelDisplayMeta> = {
  message: {
    label: "Message Scanner",
    shortLabel: "Message",
    route: "/scanner/message",
    icon: MessageSquareWarning,
  },
  url: {
    label: "URL Scanner",
    shortLabel: "URL",
    route: "/scanner/url",
    icon: Link2,
  },
  email: {
    label: "Email Analyzer",
    shortLabel: "Email",
    route: "/scanner/email",
    icon: Mail,
  },
  screenshot: {
    label: "Screenshot Analyzer",
    shortLabel: "Screenshot",
    route: "/scanner/screenshot",
    icon: Image,
  },
};
