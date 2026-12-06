import type { EmailAnalysisResult, EmailAnalyzeRequest } from "@scamshield/shared";
import type { EmailAiService } from "../../ai/services/email-ai.service.js";
import { analyzeEmailHybrid } from "../../detection/hybrid/hybrid-email-aggregator.js";

export const emailsService = {
  async analyzeEmail(
    input: EmailAnalyzeRequest,
    aiService?: EmailAiService,
  ): Promise<EmailAnalysisResult> {
    return analyzeEmailHybrid(input, aiService);
  },
};
