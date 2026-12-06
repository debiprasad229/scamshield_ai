import { awarenessGuideSchema, type AwarenessGuide } from "@scamshield/shared";

const RAW_AWARENESS_GUIDES: AwarenessGuide[] = [
  {
    id: "guide-phishing",
    slug: "phishing-messages-and-spoofed-portals",
    category: "phishing",
    categoryLabel: "Phishing",
    title: "Recognizing Phishing Messages and Spoofed Login Portals",
    severity: "critical",
    threatOverview:
      "Phishing attacks use deceptive emails, SMS messages, or chat links to impersonate trusted organizations and trick recipients into entering credentials, financial details, or personal information on lookalike websites.",
    warningSigns: [
      "Urgent deadlines claiming your account will be suspended, locked, or penalized within hours.",
      "Sender display names that look familiar while the actual email address or domain is slightly misspelled.",
      "Generic greetings paired with requests to click a link and 'verify' or 'update' account details.",
      "Shortened URLs or unfamiliar domains used in place of a service's official web address.",
    ],
    attackerTechniques: [
      "Lookalike or homograph domains (for example, swapping characters or adding extra words like '-verify' or '-support').",
      "Cloning official login pages and brand logos to capture usernames, passwords, and session cookies.",
      "Using compromised third-party email accounts or bulk SMS gateways to bypass basic spam filters.",
    ],
    preventionSteps: [
      "Never click login or verification links inside unexpected messages; open a fresh browser tab and use a saved bookmark or official app instead.",
      "Inspect the full sender address and destination domain before trusting any notification.",
      "Enable phishing-resistant multi-factor authentication (MFA) or passkeys on email, banking, and cloud accounts.",
      "Use a password manager so credentials are never auto-filled on spoofed domains.",
    ],
    recoverySteps: [
      "If you entered a password on a suspicious page, change it immediately from the official website or app and revoke active sessions.",
      "Update the password on any other account where the same password was reused.",
      "Enable or verify MFA on the affected account and review recent login activity and forwarding rules.",
      "Save screenshots or message metadata if needed and contact your service provider through its official in-app support.",
    ],
    relatedScannerPath: "/scanner/message",
  },
  {
    id: "guide-upi-payment-fraud",
    slug: "upi-and-instant-payment-fraud",
    category: "upi_payment_fraud",
    categoryLabel: "UPI & Payment Fraud",
    title: "Defending Against UPI Collect Requests and QR Payment Scams",
    severity: "critical",
    threatOverview:
      "Instant payment scams exploit confusion between receiving money and authorizing a debit. Attackers use fake collect requests, manipulated QR codes, or screen-sharing tools to drain funds.",
    warningSigns: [
      "Someone sending a payment link or QR code while claiming you need to 'scan' or 'approve' it to receive money.",
      "Collect requests arriving from unknown handles during an online marketplace sale, refund call, or prize claim.",
      "Urgent pressure to enter your UPI PIN or banking MPIN while still on a phone call.",
      "Requests to install remote-access or screen-sharing apps for 'KYC verification' or 'refund processing'.",
    ],
    attackerTechniques: [
      "Sending 'Collect / Pay' requests disguised as refund or buyer payouts so entering your PIN debits your account.",
      "Sharing QR codes encoded with a payment amount and attacker handle under the pretext of sending an advance.",
      "Coaching victims over voice calls to read out screen-sharing codes or approve notifications without reading the prompt.",
    ],
    preventionSteps: [
      "Remember that entering a UPI PIN or banking PIN is only required to send money, never to receive money.",
      "Decline unexpected collect requests immediately and block the requesting handle inside your payment app.",
      "Never install screen-sharing or remote-desktop apps at the request of callers, buyers, or support agents.",
      "Carefully read the transaction direction ('Paying' vs 'Receiving') and recipient name before approving any prompt.",
    ],
    recoverySteps: [
      "Contact your bank or payment app support immediately using the official in-app help section or the number on the back of your card.",
      "Request a temporary freeze or block on compromised cards, UPI handles, or net-banking access.",
      "Uninstall any remote-access app installed during the call and change your banking and device PINs.",
      "Preserve transaction IDs, timestamps, and screenshots for your bank's dispute process.",
    ],
    relatedScannerPath: "/scanner/screenshot",
  },
  {
    id: "guide-job-scams",
    slug: "fake-job-offers-and-task-scams",
    category: "job_scams",
    categoryLabel: "Job Scams",
    title: "Identifying Fake Job Offers and Advance-Fee Recruitment Scams",
    severity: "high",
    threatOverview:
      "Employment scams target job seekers with unsolicited high-paying remote roles, simple 'task-based' payouts, or fake interview offers that demand upfront fees, equipment deposits, or sensitive identity documents.",
    warningSigns: [
      "Unsolicited job offers received via messaging apps promising high daily pay for minimal effort or 'rating/liking' tasks.",
      "Requests to pay registration, training, background-check, or laptop/shipping fees before starting work.",
      "Interviews conducted exclusively over text chat with instant hiring and no verifiable video or in-person process.",
      "Recruiters using free webmail addresses or messaging handles instead of an official corporate domain.",
    ],
    attackerTechniques: [
      "Sending small initial payouts in 'task scams' to build trust before demanding larger prepaid deposits to 'unlock' higher tiers.",
      "Impersonating well-known companies using slightly altered domains or copied HR templates.",
      "Sending fake checks for 'home office equipment' and asking victims to wire part of the funds to a 'vendor' before the check bounces.",
    ],
    preventionSteps: [
      "Verify every job posting directly on the employer's official careers page before sharing personal documents.",
      "Never pay upfront fees, security deposits, or cryptocurrency transfers to secure employment or unlock earnings.",
      "Refuse to deposit checks from unknown employers and forward funds elsewhere.",
      "Limit sharing government IDs or bank details until you have independently verified the recruiter and offer.",
    ],
    recoverySteps: [
      "Stop all communication and do not send any additional fees to 'recover' previously paid deposits.",
      "If you shared banking details or deposited a suspicious check, notify your bank immediately.",
      "If you shared identity documents, monitor your credit/financial accounts and place fraud alerts where available.",
      "Block the recruiter's phone numbers, chat handles, and email addresses.",
    ],
    relatedScannerPath: "/scanner/email",
  },
  {
    id: "guide-investment-scams",
    slug: "fraudulent-investment-and-crypto-schemes",
    category: "investment_scams",
    categoryLabel: "Investment Scams",
    title: "Spotting Fraudulent Investment Platforms and Guaranteed-Return Schemes",
    severity: "critical",
    threatOverview:
      "Investment scammers lure victims through social media ads, messaging groups, or impersonated mentors, promising guaranteed or abnormally high returns on stocks, forex, or cryptocurrency through fake trading dashboards.",
    warningSigns: [
      "Promises of guaranteed daily/weekly profits with 'zero risk' or insider trading signals.",
      "Pressure to move conversations into private chat groups run by 'professors', 'analysts', or VIP mentors.",
      "Trading dashboards showing rapid paper profits followed by 'tax', 'liquidity', or 'withdrawal fees' when you try to cash out.",
      "Requests to fund accounts exclusively via cryptocurrency transfers, gift cards, or unrelated personal bank accounts.",
    ],
    attackerTechniques: [
      "Operating fabricated trading websites or mobile apps where balance numbers are manually controlled by scammers.",
      "Using social proof from bot or accomplice accounts inside group chats posting fake payout screenshots.",
      "Allowing one small early withdrawal to establish credibility before locking larger deposits.",
    ],
    preventionSteps: [
      "Treat any guarantee of high returns with zero risk as a major fraud indicator.",
      "Independently verify whether an investment platform or advisor is registered with your jurisdiction's financial regulator before depositing funds.",
      "Never download trading apps from direct APK links or unverified links shared in chat groups.",
      "Avoid sending funds to personal accounts or unverified crypto wallets on behalf of a trading group.",
    ],
    recoverySteps: [
      "Do not pay additional 'withdrawal taxes', 'unlock fees', or 'verification deposits' — scammers use these to extract more money.",
      "Contact your bank or payment provider immediately through official channels if you funded the scheme via bank transfer or card.",
      "Beware of 'recovery agents' who contact you claiming they can retrieve lost crypto or funds for an upfront fee.",
      "Save wallet addresses, transaction hashes, and chat logs for your own records and official dispute filings.",
    ],
    relatedScannerPath: "/scanner/url",
  },
  {
    id: "guide-impersonation",
    slug: "bank-support-and-authority-impersonation",
    category: "impersonation",
    categoryLabel: "Impersonation",
    title: "Detecting Bank, Tech Support, and Authority Impersonation",
    severity: "high",
    threatOverview:
      "Impersonation scams rely on authority and panic. Callers or messages pretend to be bank fraud teams, delivery couriers, tech support, or government officials to coerce victims into sharing credentials or transferring money.",
    warningSigns: [
      "Unsolicited calls or messages warning of an urgent arrest, legal notice, tax penalty, or compromised bank account.",
      "Demand for secrecy—telling you not to hang up or speak to family members or bank staff.",
      "Requests to transfer money into a 'safe account', buy gift cards, or convert cash into cryptocurrency to 'protect' it.",
      "Caller ID spoofing that appears to match a real bank or official office number.",
    ],
    attackerTechniques: [
      "Caller ID spoofing paired with background office noise and scripted jargon to sound authentic.",
      "Referencing basic publicly leaked details (such as your name or partial address) to appear legitimate.",
      "Keeping victims on a continuous call so they cannot pause to verify claims independently.",
    ],
    preventionSteps: [
      "Hang up on any unexpected call demanding urgent payment, secrecy, or credential sharing—caller ID can be spoofed.",
      "Call back using only the official number printed on the back of your card or listed inside your official account portal.",
      "Legitimate banks and public agencies never ask you to move funds to a 'safe' personal account or pay fines in gift cards or crypto.",
      "Pause and verify with a trusted family member or colleague before acting on high-pressure threats.",
    ],
    recoverySteps: [
      "End the call immediately and turn off any remote-access software if granted.",
      "Call your bank or financial institution directly via an official number you look up yourself.",
      "Change passwords and PINs for any accounts discussed or accessed during the interaction.",
      "Check account statements and recent payee additions for unauthorized changes.",
    ],
    relatedScannerPath: "/scanner/message",
  },
  {
    id: "guide-otp-scams",
    slug: "otp-and-verification-code-theft",
    category: "otp_scams",
    categoryLabel: "OTP Scams",
    title: "Protecting One-Time Passwords (OTPs) and Verification Codes",
    severity: "critical",
    threatOverview:
      "OTP scams trick users into reading back SMS, email, or authenticator verification codes so attackers can hijack accounts, authorize unauthorized payments, or link new devices.",
    warningSigns: [
      "A caller, buyer, or support contact asking you to share a 4- to 8-digit code 'to confirm your identity' or 'cancel a transaction'.",
      "Receiving unexpected verification codes you did not trigger, followed closely by a call or text asking for the code.",
      "Messages claiming a code was sent to you 'by mistake' and asking you to forward it.",
      "Prompts asking you to approve a push-notification login you did not initiate.",
    ],
    attackerTechniques: [
      "Triggering a real password-reset or payment-authorization request at the exact moment they speak with the victim.",
      "Using automated voice bots that mimic bank IVR menus and ask callers to key in their OTP.",
      "Exploiting SIM-swap or call-forwarding tricks when victims dial attacker-provided USSD codes.",
    ],
    preventionSteps: [
      "Never share an OTP, PIN, CVV, or MFA approval code with anyone—including callers claiming to be bank staff or tech support.",
      "Read the full SMS/notification text carefully: it states what the code authorizes (login, password reset, or payment amount).",
      "Reject unexpected MFA push prompts immediately and change your password if they repeat.",
      "Set a carrier account PIN/lock with your mobile provider to reduce SIM-swap risk.",
    ],
    recoverySteps: [
      "If you shared an OTP, contact your bank or affected service provider immediately through their official app or card number.",
      "Change the account password, sign out of all active devices, and review registered phone numbers or recovery emails.",
      "Check recent transactions, linked devices, and email forwarding rules for unauthorized edits.",
      "Switch from SMS OTPs to an authenticator app or hardware passkey wherever supported.",
    ],
    relatedScannerPath: "/scanner/message",
  },
  {
    id: "guide-fake-websites",
    slug: "lookalike-domains-and-fake-storefronts",
    category: "fake_websites",
    categoryLabel: "Fake Websites",
    title: "Verifying Lookalike Domains and Fake E-Commerce Storefronts",
    severity: "high",
    threatOverview:
      "Fraudulent websites clone well-known brands, payment portals, or online stores—often promoted via search ads or social media—to capture card numbers, login credentials, or payments for goods that never arrive.",
    warningSigns: [
      "Domain names with subtle typos, extra hyphens, or unusual top-level extensions impersonating major brands.",
      "Unrealistic site-wide discounts (such as 80–90% off flagship products) paired with countdown timers.",
      "Missing verifiable company address, broken policy pages, or checkout flows that only accept direct transfers/crypto.",
      "Ads at the top of search results leading to a different domain than the official brand website.",
    ],
    attackerTechniques: [
      "Typosquatting and combosquatting (registering domains like 'brand-deals-online' or swapping 'rn' for 'm').",
      "Using valid HTTPS padlock certificates on malicious domains to appear trustworthy to casual visitors.",
      "Scraping legitimate product photos and reviews to build convincing storefronts in hours.",
    ],
    preventionSteps: [
      "Check the exact domain name in the address bar before logging in or entering payment details—an HTTPS padlock only means traffic is encrypted, not that the site is legitimate.",
      "Access banking, shopping, and government services via saved bookmarks rather than sponsored search ads.",
      "Use virtual cards or payment methods with buyer protection when shopping on unfamiliar storefronts.",
      "Scan unfamiliar links before opening them using a URL analysis tool.",
    ],
    recoverySteps: [
      "If you entered card details on a fake website, freeze or replace the card immediately through your bank's official app.",
      "If you reused a password on a spoofed login page, change it on the legitimate site and anywhere else it was used.",
      "Dispute unauthorized or undelivered charges promptly with your card issuer or payment provider.",
      "Close the browser tab, clear saved autofill entries if needed, and avoid revisiting the URL.",
    ],
    relatedScannerPath: "/scanner/url",
  },
];

export const AWARENESS_GUIDES: readonly AwarenessGuide[] = RAW_AWARENESS_GUIDES.map((guide) =>
  awarenessGuideSchema.parse(guide),
);
