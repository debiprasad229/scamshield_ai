import { geminiStructuredOutputSchema } from "@scamshield/shared";
import {
  MESSAGE_ANALYSIS_SYSTEM_INSTRUCTION,
  buildUntrustedMessagePrompt,
} from "../prompts/message-analysis.prompt.js";
import { geminiProvider } from "../providers/gemini.provider.js";
import type { AiJsonProvider, MessageAiAnalysisOutcome } from "../types/index.js";

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export class MessageAiService {
  constructor(private readonly provider: AiJsonProvider = geminiProvider) {}

  async analyzeMessage(params: {
    readonly text: string;
    readonly sender?: string;
    readonly timeoutMs?: number;
  }): Promise<MessageAiAnalysisOutcome> {
    const response = await this.provider.generateStructuredJson({
      systemInstruction: MESSAGE_ANALYSIS_SYSTEM_INSTRUCTION,
      userPrompt: buildUntrustedMessagePrompt(params.text, params.sender),
      ...(params.timeoutMs !== undefined ? { timeoutMs: params.timeoutMs } : {}),
    });

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        reason: response.reason,
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripJsonCodeFences(response.rawText));
    } catch {
      return {
        ok: false,
        status: "invalid_response",
        reason: "Gemini AI returned malformed JSON.",
      };
    }

    const validated = geminiStructuredOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        status: "invalid_response",
        reason: "Gemini AI response failed structured schema validation.",
      };
    }

    return {
      ok: true,
      data: validated.data,
      model: response.model,
    };
  }
}

export const messageAiService = new MessageAiService();
