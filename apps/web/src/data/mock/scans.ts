import type { RiskLevel, ScanChannel } from "@scamshield/shared";

/**
 * Phase 2 UI Preview Dataset (Strictly separated from future MongoDB/Gemini APIs).
 * These records are illustrative UI samples only and do not represent real detections.
 */
export interface MockScanRecord {
  readonly id: string;
  readonly channel: ScanChannel;
  readonly title: string;
  readonly targetPreview: string;
  readonly riskLevel: RiskLevel;
  readonly scannedAt: string;
  readonly category: string;
  readonly summary: string;
  readonly indicators: readonly string[];
  readonly recommendations: readonly string[];
  readonly isSampleData: true;
}

export const MOCK_SCAN_RECORDS: readonly MockScanRecord[] = [
  {
    id: "SMP-2026-0108",
    channel: "url",
    title: "Lookalike Banking Portal Link",
    targetPreview: "https://secure-verify-chase-alerts.example.net/login",
    riskLevel: "critical",
    scannedAt: "2026-12-06T09:42:00Z",
    category: "Credential Phishing",
    summary:
      "Sample record demonstrating brand-impersonating subdomain structure and credential-harvesting path.",
    indicators: [
      "Non-official root domain mimicking a financial institution",
      "Urgency keyword ('alerts', 'verify') inside hostname",
      "Direct login path on unverified third-party domain",
    ],
    recommendations: [
      "Do not enter credentials or two-factor codes on this domain.",
      "Navigate manually to the bank's verified domain or official mobile app.",
      "Report and block the sender if received via SMS or email.",
    ],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0107",
    channel: "message",
    title: "Parcel Customs Fee SMS Lure",
    targetPreview:
      "USPS Notice: Your package is held at customs. Confirm address and pay $2.99 fee within 12 hours...",
    riskLevel: "high",
    scannedAt: "2026-12-06T08:15:00Z",
    category: "Smishing / Delivery Scam",
    summary:
      "Sample record illustrating artificial 12-hour urgency combined with a micro-fee payment lure.",
    indicators: [
      "Shortened deadline ('within 12 hours') to suppress verification",
      "Small fee request commonly used to capture payment card details",
      "Unsolicited delivery claim without an official tracking number",
    ],
    recommendations: [
      "Never click payment links inside unsolicited delivery texts.",
      "Check parcel status exclusively via the carrier's official website.",
    ],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0106",
    channel: "email",
    title: "Urgent Payroll Update Request",
    targetPreview:
      "From: HR Payroll Desk <payroll-update@external-mail.example> — Re: Immediate direct deposit change",
    riskLevel: "high",
    scannedAt: "2026-12-05T17:50:00Z",
    category: "Business Email Compromise",
    summary:
      "Sample record illustrating display-name spoofing and external reply-to mismatch targeting payroll.",
    indicators: [
      "Display name implies internal HR while sender domain is external",
      "Requests rapid modification of financial routing details",
    ],
    recommendations: [
      "Confirm payroll changes verbally or via internal directory before replying.",
      "Inspect raw sender domain and authentication headers.",
    ],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0105",
    channel: "screenshot",
    title: "Fake Antivirus Renewal Popup",
    targetPreview: "Captured browser overlay: 'System Infected — Call Support Toll-Free Now'",
    riskLevel: "critical",
    scannedAt: "2026-12-05T14:20:00Z",
    category: "Tech Support Fraud",
    summary:
      "Sample record representing scareware browser overlays urging victims to call fraudulent support lines.",
    indicators: [
      "Full-screen alarm styling mimicking OS security alerts",
      "Unverified toll-free phone number requesting remote desktop access",
    ],
    recommendations: [
      "Close the browser tab or force-quit the browser; do not call the number.",
      "Never grant remote-access permissions to unsolicited callers.",
    ],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0104",
    channel: "email",
    title: "Monthly Cloud Billing Statement",
    targetPreview: "From: billing@verified-vendor.example — Invoice #44910 available in portal",
    riskLevel: "safe",
    scannedAt: "2026-12-05T11:05:00Z",
    category: "Legitimate Notification",
    summary:
      "Sample record showing a benign billing notification directing users to sign in via the standard portal.",
    indicators: [
      "Matches known vendor domain without urgency manipulation",
      "No credential prompt or unexpected attachment",
    ],
    recommendations: ["No action needed; standard informational message."],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0103",
    channel: "url",
    title: "Promotional Coupon Redirect Link",
    targetPreview: "https://promo-tracker.example.org/r?campaign=winter-sale",
    riskLevel: "low",
    scannedAt: "2026-12-04T19:30:00Z",
    category: "Marketing Redirect",
    summary:
      "Sample record demonstrating an opaque marketing tracking redirect with low phishing indicators.",
    indicators: ["Contains multi-hop query redirect parameters"],
    recommendations: [
      "Prefer visiting the merchant homepage directly if unsure of the final destination.",
    ],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0102",
    channel: "message",
    title: "Two-Factor Verification Code Notice",
    targetPreview: "Your verification code is 482910. Never share this code with anyone.",
    riskLevel: "safe",
    scannedAt: "2026-12-04T16:12:00Z",
    category: "Expected Security Alert",
    summary:
      "Sample record illustrating a standard one-time passcode notice containing no external links.",
    indicators: ["No embedded URLs or callback phone numbers"],
    recommendations: [
      "If you did not request this code, rotate your account password immediately.",
    ],
    isSampleData: true,
  },
  {
    id: "SMP-2026-0101",
    channel: "screenshot",
    title: "Marketplace QR Payment Confirmation",
    targetPreview: "Screenshot showing QR code claiming instant escrow release upon scan",
    riskLevel: "medium",
    scannedAt: "2026-12-04T10:08:00Z",
    category: "QR / Escrow Fraud",
    summary:
      "Sample record highlighting off-platform QR codes used to redirect buyers to fraudulent payment flows.",
    indicators: [
      "Asks user to leave official marketplace escrow flow via QR code",
      "Claims funds release requires upfront verification scan",
    ],
    recommendations: [
      "Keep all marketplace payments inside the official platform checkout.",
      "Inspect decoded QR URLs before opening them.",
    ],
    isSampleData: true,
  },
] as const;
