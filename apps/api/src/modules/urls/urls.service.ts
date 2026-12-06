import type { UrlAnalysisResult, UrlAnalyzeRequest } from "@scamshield/shared";
import type { UrlAiService } from "../../ai/services/url-ai.service.js";
import { analyzeUrlHybrid } from "../../detection/hybrid/hybrid-url-aggregator.js";
import type { UrlReputationProvider } from "../../detection/urls/reputation.provider.js";

export const urlsService = {
  async analyzeUrl(
    input: UrlAnalyzeRequest,
    deps?: {
      aiService?: UrlAiService;
      reputationProvider?: UrlReputationProvider;
    },
  ): Promise<UrlAnalysisResult> {
    return analyzeUrlHybrid(
      {
        url: input.url,
        ...(input.sourceNote ? { sourceNote: input.sourceNote } : {}),
      },
      deps,
    );
  },
};
