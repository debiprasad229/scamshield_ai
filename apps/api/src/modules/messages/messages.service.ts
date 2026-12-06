import type { DetectionResult, MessageAnalyzeRequest } from "@scamshield/shared";
import type { MessageAiService } from "../../ai/services/message-ai.service.js";
import { analyzeMessageHybrid } from "../../detection/hybrid/hybrid-risk-aggregator.js";

export const messagesService = {
  async analyzeMessage(
    input: MessageAnalyzeRequest,
    aiService?: MessageAiService,
  ): Promise<DetectionResult> {
    return analyzeMessageHybrid(
      {
        text: input.text,
        ...(input.sender ? { sender: input.sender } : {}),
      },
      aiService,
    );
  },
};
