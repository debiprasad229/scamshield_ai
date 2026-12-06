import type { DetectionAnalyzeRequest, DetectionResult } from "@scamshield/shared";
import { analyzeText } from "../../detection/risk-engine.js";

/**
 * Express-independent service interface for the deterministic detection engine.
 * Reusable by future messages, urls, and emails modules.
 */
export const detectionService = {
  analyzeText(input: DetectionAnalyzeRequest): DetectionResult {
    return analyzeText({
      text: input.text,
      scanType: input.scanType,
    });
  },
};
