import { geminiStructuredOutputSchema, type UrlComponentInfo } from "@scamshield/shared";
import {
  URL_ANALYSIS_SYSTEM_INSTRUCTION,
  buildUntrustedUrlPrompt,
} from "../prompts/url-analysis.prompt.js";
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

export class UrlAiService {
  constructor(private readonly provider: AiJsonProvider = geminiProvider) {}

  async analyzeUrl(params: {
    readonly urlInfo: UrlComponentInfo;
    readonly sourceNote?: string;
    readonly timeoutMs?: number;
  }): Promise<MessageAiAnalysisOutcome> {
    const response = await this.provider.generateStructuredJson({
      systemInstruction: URL_ANALYSIS_SYSTEM_INSTRUCTION,
      userPrompt: buildUntrustedUrlPrompt(params.urlInfo, params.sourceNote),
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
        reason: "Gemini AI returned malformed JSON for URL analysis.",
      };
    }

    const validated = geminiStructuredOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        status: "invalid_response",
        reason: "Gemini AI URL response failed structured schema validation.",
      };
    }

    return {
      ok: true,
      data: validated.data,
      model: response.model,
    };
  }
}

export const urlAiService = new UrlAiService();
