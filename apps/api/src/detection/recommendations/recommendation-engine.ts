import type { DetectedIndicator, DetectionCategory } from "@scamshield/shared";

const CATEGORY_RECOMMENDATIONS: Record<DetectionCategory, readonly string[]> = {
  credential_theft: [
    "Never share OTPs, verification codes, PINs, passwords, or payment card details via messages or links.",
    "If you already disclosed credentials, immediately change your password and contact your financial institution.",
  ],
  urgency_pressure: [
    "Pause before acting on urgent deadlines or suspension threats—scammers use time pressure to prevent verification.",
  ],
  impersonation: [
    "Contact the claimed bank, courier, employer, or government agency directly through its official website or verified phone number.",
  ],
  financial_scam: [
    "Verify any payment, refund, or prize claim through official channels and avoid irreversible payments such as gift cards or cryptocurrency.",
  ],
  job_scam: [
    "Do not pay recruitment, registration, interview, or equipment fees without independently verifying the employer.",
  ],
  link_indicator: [
    "Do not click shortened, IP-based, or lookalike URLs; type the official domain directly into your browser.",
  ],
};

/**
 * Produces practical, non-duplicated safety recommendations strictly aligned
 * with the categories actually detected in the analyzed input.
 */
export function generateRecommendations(indicators: readonly DetectedIndicator[]): string[] {
  if (indicators.length === 0) {
    return [
      "No common scam indicators were detected by heuristic rules. Continue verifying unexpected requests through official channels.",
    ];
  }

  const recommendations: string[] = [];
  const seen = new Set<string>();

  for (const indicator of indicators) {
    const categoryRecs = CATEGORY_RECOMMENDATIONS[indicator.category];
    for (const rec of categoryRecs) {
      if (!seen.has(rec)) {
        seen.add(rec);
        recommendations.push(rec);
      }
    }
  }

  return recommendations;
}
