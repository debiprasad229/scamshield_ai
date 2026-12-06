import type { DetectionRuleDefinition } from "../types/index.js";

const DEFENSIVE_CREDENTIAL_EXCLUSIONS: readonly RegExp[] = [
  /\b(?:never|do\s+not|don't|will\s+never|won't)\s+(?:ask|request|share|disclose|give)\b/i,
  /\bfor\s+your\s+security,?\s+(?:never|do\s+not)\b/i,
];

/**
 * Configurable deterministic detection rules across all 6 scam indicator categories.
 * Rules use contextual multi-token patterns and negative exclusions rather than
 * isolated single-keyword matching.
 */
export const DETECTION_RULES: readonly DetectionRuleDefinition[] = [
  // =========================================================================
  // A. Urgency and Pressure
  // =========================================================================
  {
    id: "URG-001",
    title: "Immediate Account Suspension Threat",
    category: "urgency_pressure",
    severity: "high",
    weight: 20,
    description: "Threatens imminent account suspension, lock, or closure to force rapid action.",
    explanationTemplate: "Threatens account suspension or deactivation unless immediate action is taken.",
    patterns: [
      {
        regex:
          /\b(?:account|profile|card|access|service)\b.{0,35}\b(?:will\s+be|has\s+been|is\s+about\s+to\s+be|scheduled\s+to\s+be)\s+(?:suspended|locked|frozen|closed|terminated|deactivated|restricted)\b/i,
        confidence: 0.9,
      },
      {
        regex:
          /\b(?:avoid|prevent)\s+(?:account\s+)?(?:suspension|closure|termination|deactivation|lockout)\b/i,
        confidence: 0.85,
      },
    ],
  },
  {
    id: "URG-002",
    title: "Urgent Payment or Action Demand",
    category: "urgency_pressure",
    severity: "high",
    weight: 18,
    description: "Demands immediate payment or compliance under threat of penalty.",
    explanationTemplate: "Uses urgent payment or compliance demands paired with penalty language.",
    patterns: [
      {
        regex:
          /\b(?:pay|settle|send|transfer|clear)\b.{0,25}\b(?:immediately|urgently|right\s+now|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|today)\b.{0,35}\b(?:avoid|penalty|fine|legal|arrest|warrant|suspension|fee)\b/i,
        confidence: 0.9,
      },
      {
        regex:
          /\b(?:immediate\s+(?:payment|action)\s+required|act\s+immediately\s+to\s+avoid|failure\s+to\s+(?:pay|respond|verify)\s+will\s+result)\b/i,
        confidence: 0.85,
      },
    ],
  },
  {
    id: "URG-003",
    title: "Limited-Time / Countdown Pressure",
    category: "urgency_pressure",
    severity: "medium",
    weight: 13,
    description: "Imposes tight artificial deadlines or final-warning framing.",
    explanationTemplate: "Applies artificial time pressure (short deadline or final warning).",
    patterns: [
      {
        regex:
          /\b(?:expires?\s+in\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|within\s+(?:the\s+next\s+)?(?:1|2|6|12|24|48)\s*(?:hours?|hrs?)|final\s+(?:notice|warning|reminder)|last\s+chance\s+to\s+(?:claim|verify|confirm))\b/i,
        confidence: 0.8,
      },
    ],
  },
  {
    id: "URG-004",
    title: "Threatening or Fear-Based Language",
    category: "urgency_pressure",
    severity: "high",
    weight: 18,
    description: "Uses legal threats, arrest warnings, or alarming security claims.",
    explanationTemplate: "Uses fear-inducing legal, arrest, or unauthorized-access threats.",
    patterns: [
      {
        regex:
          /\b(?:arrest\s+warrant|legal\s+action\s+(?:will\s+be|has\s+been)\s+(?:taken|initiated)|court\s+summons|prosecution|police\s+report)\b/i,
        confidence: 0.85,
      },
      {
        regex:
          /\b(?:unauthorized\s+(?:login|transaction|activity|access)\s+detected).{0,45}\b(?:verify|confirm|secure|click|call)\b/i,
        confidence: 0.8,
      },
    ],
  },

  // =========================================================================
  // B. Credential Theft
  // =========================================================================
  {
    id: "CRED-001",
    title: "OTP / Verification Code Solicitation",
    category: "credential_theft",
    severity: "critical",
    weight: 32,
    description: "Requests or instructs the recipient to share, reply with, or enter an OTP.",
    explanationTemplate: "Solicits a one-time passcode (OTP) or verification code.",
    patterns: [
      {
        regex:
          /\b(?:share|send|reply\s+with|provide|forward|read\s+out|tell\s+us|enter|confirm)\b.{0,30}\b(?:your\s+)?(?:otp|one[-\s]?time\s+(?:password|passcode|pin|code)|verification\s+code|2fa\s+code|security\s+code)\b/i,
        confidence: 0.95,
        excludeIfMatches: DEFENSIVE_CREDENTIAL_EXCLUSIONS,
      },
      {
        regex:
          /\b(?:otp|verification\s+code|one[-\s]?time\s+code)\b.{0,25}\b(?:to\s+(?:cancel|stop|verify|complete|confirm|unlock))\b/i,
        confidence: 0.9,
        excludeIfMatches: DEFENSIVE_CREDENTIAL_EXCLUSIONS,
      },
    ],
  },
  {
    id: "CRED-002",
    title: "PIN or Password Solicitation",
    category: "credential_theft",
    severity: "critical",
    weight: 30,
    description: "Requests account passwords, ATM PINs, or login passcodes.",
    explanationTemplate: "Requests sensitive authentication credentials such as a PIN or password.",
    patterns: [
      {
        regex:
          /\b(?:enter|confirm|verify|provide|send|update|submit|share)\b.{0,25}\b(?:your\s+)?(?:atm\s+pin|card\s+pin|login\s+password|account\s+password|password|passcode|secret\s+pin)\b/i,
        confidence: 0.95,
        excludeIfMatches: DEFENSIVE_CREDENTIAL_EXCLUSIONS,
      },
    ],
  },
  {
    id: "CRED-003",
    title: "Bank Account Information Request",
    category: "credential_theft",
    severity: "high",
    weight: 24,
    description: "Solicits bank account numbers, routing numbers, or IBAN details.",
    explanationTemplate: "Requests sensitive bank account or routing details.",
    patterns: [
      {
        regex:
          /\b(?:provide|confirm|verify|update|send|enter)\b.{0,30}\b(?:bank\s+account\s+(?:number|details)|routing\s+number|iban|swift\s+code|sort\s+code|ssn|social\s+security\s+number)\b/i,
        confidence: 0.9,
        excludeIfMatches: DEFENSIVE_CREDENTIAL_EXCLUSIONS,
      },
    ],
  },
  {
    id: "CRED-004",
    title: "Payment Card Details Request",
    category: "credential_theft",
    severity: "critical",
    weight: 30,
    description: "Requests credit/debit card numbers, CVV, or expiration dates.",
    explanationTemplate: "Solicits payment card credentials (card number, CVV, or expiry).",
    patterns: [
      {
        regex:
          /\b(?:enter|confirm|verify|provide|update|submit)\b.{0,30}\b(?:credit\s+card|debit\s+card|card\s+number|cvv|cvc|security\s+code|expir(?:y|ation)\s+date|billing\s+details)\b/i,
        confidence: 0.92,
        excludeIfMatches: DEFENSIVE_CREDENTIAL_EXCLUSIONS,
      },
    ],
  },

  // =========================================================================
  // C. Impersonation
  // =========================================================================
  {
    id: "IMP-001",
    title: "Bank or Financial Institution Impersonation",
    category: "impersonation",
    severity: "high",
    weight: 18,
    description: "Claims to be a bank security or fraud team demanding verification.",
    explanationTemplate: "Claims to represent a bank or fraud team requiring urgent verification.",
    patterns: [
      {
        regex:
          /\b(?:bank\s+(?:security|fraud)\s+(?:team|department|desk)|(?:chase|wells\s*fargo|bank\s+of\s+america|citibank|paypal)\s+(?:security|fraud|alert|support))\b.{0,50}\b(?:verify|confirm|suspended|locked|click|call|otp|pin)\b/i,
        confidence: 0.85,
      },
    ],
  },
  {
    id: "IMP-002",
    title: "Government or Tax Authority Impersonation",
    category: "impersonation",
    severity: "high",
    weight: 22,
    description: "Impersonates tax, customs, or law-enforcement agencies.",
    explanationTemplate: "References government, tax, or law-enforcement authority to pressure action.",
    patterns: [
      {
        regex:
          /\b(?:irs|hmrc|social\s+security\s+administration|tax\s+(?:authority|office|department)|federal\s+(?:bureau|reserve)|customs\s+(?:office|authority))\b.{0,55}\b(?:refund|owe|fine|warrant|suspended|arrest|verify|pay|claim)\b/i,
        confidence: 0.88,
      },
    ],
  },
  {
    id: "IMP-003",
    title: "Delivery or Courier Impersonation",
    category: "impersonation",
    severity: "medium",
    weight: 16,
    description: "Impersonates courier services with failed delivery or fee lures.",
    explanationTemplate: "Uses courier/parcel branding paired with fee, address, or redelivery lures.",
    patterns: [
      {
        regex:
          /\b(?:usps|fedex|ups|dhl|royal\s+mail|postal\s+service|parcel|package|delivery)\b.{0,55}\b(?:held\s+at\s+(?:customs|warehouse)|incomplete\s+address|redelivery\s+fee|customs\s+(?:fee|duty)|confirm\s+(?:your\s+)?address|pay\s+\$?\d)\b/i,
        confidence: 0.88,
      },
    ],
  },
  {
    id: "IMP-004",
    title: "Customer or Tech Support Impersonation",
    category: "impersonation",
    severity: "high",
    weight: 20,
    description: "Poses as tech/customer support urging remote access or toll-free callback.",
    explanationTemplate: "Poses as technical or customer support requesting remote access or urgent callback.",
    patterns: [
      {
        regex:
          /\b(?:tech\s+support|customer\s+support|microsoft\s+support|apple\s+support|help\s*desk|security\s+alert)\b.{0,55}\b(?:call\s+(?:toll[-\s]?free|now|immediately)|anydesk|teamviewer|remote\s+access|virus\s+detected|device\s+(?:infected|locked))\b/i,
        confidence: 0.9,
      },
    ],
  },
  {
    id: "IMP-005",
    title: "Employer, HR, or Executive Impersonation",
    category: "impersonation",
    severity: "high",
    weight: 20,
    description: "Impersonates HR, payroll, or executives requesting urgent transfers or gift cards.",
    explanationTemplate: "Impersonates internal leadership or HR/payroll for urgent financial changes.",
    patterns: [
      {
        regex:
          /\b(?:ceo|cfo|hr\s+(?:department|desk|payroll)|payroll\s+team|managing\s+director)\b.{0,60}\b(?:gift\s+cards?|wire\s+transfer|direct\s+deposit|bank\s+(?:account|routing)|urgent\s+favor|in\s+a\s+meeting)\b/i,
        confidence: 0.85,
      },
    ],
  },

  // =========================================================================
  // D. Financial Scams
  // =========================================================================
  {
    id: "FIN-001",
    title: "Lottery, Prize, or Sweepstakes Claim",
    category: "financial_scam",
    severity: "high",
    weight: 26,
    description: "Claims the recipient won an unexpected lottery, prize, or cash grant.",
    explanationTemplate: "Promises an unsolicited lottery, prize, or sweepstakes payout.",
    patterns: [
      {
        regex:
          /\b(?:you\s+(?:have\s+)?won|congratulations[!,.]?\s+you(?:'ve|\s+have)?\s+(?:been\s+selected|won)|claim\s+your\s+(?:prize|winnings|reward|jackpot|lottery)|lucky\s+winner)\b/i,
        confidence: 0.92,
      },
    ],
  },
  {
    id: "FIN-002",
    title: "Fake Refund or Unclaimed Rebate Lure",
    category: "financial_scam",
    severity: "medium",
    weight: 18,
    description: "Offers an unexpected tax, utility, or subscription refund requiring link clicks.",
    explanationTemplate: "Uses an unexpected refund or rebate claim to prompt link interaction or data entry.",
    patterns: [
      {
        regex:
          /\b(?:unclaimed\s+(?:tax\s+)?refund|eligible\s+for\s+a\s+refund|claim\s+your\s+refund|refund\s+of\s+\$?\d+(?:\.\d{2})?\s+is\s+(?:pending|ready))\b/i,
        confidence: 0.85,
      },
    ],
  },
  {
    id: "FIN-003",
    title: "Suspicious Payment Method Demand",
    category: "financial_scam",
    severity: "high",
    weight: 25,
    description: "Requests payment via gift cards, cryptocurrency, or irreversible transfers.",
    explanationTemplate: "Demands payment through high-risk, irreversible channels (gift cards or crypto).",
    patterns: [
      {
        regex:
          /\b(?:pay|send|purchase|buy)\b.{0,35}\b(?:gift\s+cards?|itunes\s+card|google\s+play\s+card|steam\s+card|bitcoin|usdt|crypto(?:currency)?|wire\s+transfer)\b/i,
        confidence: 0.9,
      },
    ],
  },
  {
    id: "FIN-004",
    title: "Advance-Fee / Clearance Fee Request",
    category: "financial_scam",
    severity: "high",
    weight: 24,
    description: "Requires an upfront processing, customs, or release fee before delivering value.",
    explanationTemplate: "Requests an upfront processing, clearance, or release fee.",
    patterns: [
      {
        regex:
          /\b(?:pay|send)\b.{0,30}\b(?:processing\s+fee|clearance\s+fee|customs\s+(?:fee|duty)|release\s+fee|activation\s+fee|delivery\s+fee)\b/i,
        confidence: 0.88,
      },
    ],
  },
  {
    id: "FIN-005",
    title: "Guaranteed Investment Return Promise",
    category: "financial_scam",
    severity: "high",
    weight: 24,
    description: "Promises risk-free profits, doubled money, or guaranteed trading returns.",
    explanationTemplate: "Makes unrealistic or guaranteed investment return claims.",
    patterns: [
      {
        regex:
          /\b(?:guaranteed\s+(?:profit|returns?|income)|risk[-\s]?free\s+(?:investment|trading|profit)|double\s+your\s+(?:money|crypto|bitcoin)|100%\s+(?:profit|guaranteed\s+returns?))\b/i,
        confidence: 0.92,
      },
    ],
  },

  // =========================================================================
  // E. Job and Employment Scams
  // =========================================================================
  {
    id: "JOB-001",
    title: "Guaranteed Employment / Unrealistic Remote Pay",
    category: "job_scam",
    severity: "high",
    weight: 26,
    description: "Promises guaranteed hiring or high daily pay with no interview or experience.",
    explanationTemplate: "Advertises guaranteed employment or unusually high pay without standard vetting.",
    patterns: [
      {
        regex:
          /\b(?:guaranteed\s+(?:job|employment|hiring)|no\s+(?:interview|experience)\s+(?:needed|required)|earn\s+\$?\d{3,4}\s*(?:per\s+day|daily|a\s+day)\s+(?:from\s+home|working\s+remotely))\b/i,
        confidence: 0.88,
      },
    ],
  },
  {
    id: "JOB-002",
    title: "Job Registration or Onboarding Fee Request",
    category: "job_scam",
    severity: "high",
    weight: 30,
    description: "Requires candidates to pay registration, training, or equipment fees.",
    explanationTemplate: "Requests an upfront registration, training, or equipment fee for employment.",
    patterns: [
      {
        regex:
          /\b(?:registration\s+fee|onboarding\s+fee|training\s+fee|equipment\s+deposit|starter\s+kit\s+fee|refundable\s+security\s+deposit)\b.{0,45}\b(?:job|position|start\s+(?:working|your\s+job)|offer|hiring|employment)\b|\b(?:job|position|employment|offer)\b.{0,45}\b(?:registration\s+fee|onboarding\s+fee|training\s+fee|equipment\s+deposit)\b/i,
        confidence: 0.92,
      },
    ],
  },
  {
    id: "JOB-003",
    title: "Interview or Visa Fee Request",
    category: "job_scam",
    severity: "high",
    weight: 26,
    description: "Charges applicants upfront for interviews or employment visa processing.",
    explanationTemplate: "Solicits an upfront interview or visa processing fee from job applicants.",
    patterns: [
      {
        regex:
          /\b(?:interview\s+fee|visa\s+processing\s+fee|background\s+check\s+fee)\b.{0,35}\b(?:pay|send|required|before|confirm)\b|\b(?:pay|send)\b.{0,25}\b(?:interview\s+fee|visa\s+processing\s+fee)\b/i,
        confidence: 0.9,
      },
    ],
  },
  {
    id: "JOB-004",
    title: "Suspicious Task / Messaging-App Recruitment",
    category: "job_scam",
    severity: "medium",
    weight: 18,
    description: "Unsolicited recruitment via Telegram/WhatsApp for simple paid tasks.",
    explanationTemplate: "Matches task-scam recruitment lures conducted via messaging apps.",
    patterns: [
      {
        regex:
          /\b(?:whatsapp|telegram)\b.{0,45}\b(?:part[-\s]?time\s+job|simple\s+tasks?|like\s+videos|rate\s+apps|daily\s+salary|recruitment\s+manager)\b|\b(?:hr|recruiter)\b.{0,35}\b(?:contact\s+us\s+on\s+(?:whatsapp|telegram)|telegram\s+@)\b/i,
        confidence: 0.85,
      },
    ],
  },
] as const;
