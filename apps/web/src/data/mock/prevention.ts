export type PreventionCategory =
  | "Phishing & Credential Theft"
  | "SMS & Delivery Lures"
  | "Email & BEC Spoofing"
  | "Payment & QR Fraud"
  | "Tech Support & Urgency Scams";

export interface PreventionGuide {
  readonly id: string;
  readonly category: PreventionCategory;
  readonly title: string;
  readonly threatOverview: string;
  readonly severityTag: "High Impact" | "Critical Risk" | "Common Vector";
  readonly redFlags: readonly string[];
  readonly recommendations: readonly string[];
}

export const PREVENTION_CATEGORIES: readonly PreventionCategory[] = [
  "Phishing & Credential Theft",
  "SMS & Delivery Lures",
  "Email & BEC Spoofing",
  "Payment & QR Fraud",
  "Tech Support & Urgency Scams",
] as const;

export const MOCK_PREVENTION_GUIDES: readonly PreventionGuide[] = [
  {
    id: "guide-phishing-domains",
    category: "Phishing & Credential Theft",
    title: "Spotting Lookalike Domains & Fake Login Portals",
    threatOverview:
      "Attackers register domains that swap characters or embed trusted brand names inside subdomains to steal passwords and MFA codes.",
    severityTag: "Critical Risk",
    redFlags: [
      "Trusted brand name appears before a hyphen or subdomain rather than the root domain.",
      "Shortened links hiding the actual destination inside urgent login messages.",
      "Login forms requesting recovery phrases, PINs, or full card numbers.",
    ],
    recommendations: [
      "Use a password manager—it will not autofill credentials on lookalike domains.",
      "Enable phishing-resistant MFA (passkeys or hardware security keys) where supported.",
      "Type sensitive bank or cloud URLs manually or use saved bookmarks.",
    ],
  },
  {
    id: "guide-smishing-delivery",
    category: "SMS & Delivery Lures",
    title: "Defending Against Parcel Fee & Account Alert Texts",
    threatOverview:
      "Smishing campaigns exploit routine package deliveries and bank alerts with 12–24 hour deadlines to trigger impulsive taps.",
    severityTag: "Common Vector",
    redFlags: [
      "Requests a small customs or redelivery fee ($1–$5) via an unfamiliar link.",
      "Sent from an ordinary mobile number or random email address instead of a short code.",
      "Threatens immediate account suspension or return-to-sender action.",
    ],
    recommendations: [
      "Track packages strictly through the merchant or carrier's official website.",
      "Never reply with 'YES' or personal details to suspicious automated texts.",
      "Forward suspicious SMS messages to your carrier's spam reporting number.",
    ],
  },
  {
    id: "guide-bec-email",
    category: "Email & BEC Spoofing",
    title: "Verifying Executive & Vendor Payment Requests",
    threatOverview:
      "Business Email Compromise (BEC) relies on display-name impersonation or compromised threads to divert wire transfers and payroll updates.",
    severityTag: "High Impact",
    redFlags: [
      "Display name matches a manager or vendor, but the domain after '@' is slightly altered.",
      "Sudden change in bank routing numbers paired with 'confidential' or 'urgent' framing.",
      "Reply-To header points to an unrelated free webmail address.",
    ],
    recommendations: [
      "Confirm any bank-detail or gift-card request via a known phone number out of band.",
      "Inspect the full sender email address—not just the display name.",
      "Enforce dual-approval workflows for vendor invoice and payroll modifications.",
    ],
  },
  {
    id: "guide-qr-payment",
    category: "Payment & QR Fraud",
    title: "Avoiding Off-Platform QR & Fake Escrow Scams",
    threatOverview:
      "Scammers send screenshots of QR codes or fabricated payment confirmations claiming you must scan to 'receive' or 'verify' funds.",
    severityTag: "High Impact",
    redFlags: [
      "Buyer or seller insists on moving conversation and payment outside marketplace chat.",
      "QR code claims you need to pay or enter card info to unlock incoming money.",
      "Cropped payment receipt screenshots missing verifiable transaction IDs.",
    ],
    recommendations: [
      "Remember: receiving legitimate money never requires entering your card PIN or CVV.",
      "Preview decoded QR destinations before opening them in a browser.",
      "Verify funds directly inside your banking or payment app, never from screenshots.",
    ],
  },
  {
    id: "guide-tech-support",
    category: "Tech Support & Urgency Scams",
    title: "Handling Fake Security Popups & Remote Support Traps",
    threatOverview:
      "Malicious ads and redirects lock browsers with loud warnings urging users to call fake support numbers and install remote-access tools.",
    severityTag: "Critical Risk",
    redFlags: [
      "Browser popup claims your device is locked or infected and lists a phone number.",
      "Caller demands payment in gift cards, crypto, or wire transfers for 'cleanup'.",
      "Pressure to install AnyDesk, TeamViewer, or similar remote control utilities.",
    ],
    recommendations: [
      "Close the browser tab or terminate the browser process; genuine OS alerts never ask you to call a random number.",
      "Never grant remote screen control to unsolicited support agents.",
      "Run a trusted local OS security scan if a suspicious download occurred.",
    ],
  },
] as const;

export const SAFETY_HYGIENE_CHECKLIST = [
  {
    id: "hygiene-mfa",
    label: "Enable multi-factor authentication on email, banking, and cloud accounts.",
  },
  {
    id: "hygiene-pw",
    label: "Use unique, password-manager-generated passwords for every service.",
  },
  {
    id: "hygiene-oob",
    label: "Verify urgent money or credential requests via an independent channel.",
  },
  {
    id: "hygiene-updates",
    label: "Keep browser, OS, and mobile security patches up to date.",
  },
] as const;
