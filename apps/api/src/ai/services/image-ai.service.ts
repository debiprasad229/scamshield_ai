import { geminiStructuredOutputSchema, type AllowedImageMimeType } from "@scamshield/shared";
import {
  IMAGE_ANALYSIS_SYSTEM_INSTRUCTION,
  buildUntrustedImagePrompt,
} from "../prompts/image-analysis.prompt.js";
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

export class ImageAiService {
  constructor(private readonly provider: AiJsonProvider = geminiProvider) {}

  async analyzeImage(params: {
    readonly imageBase64: string;
    readonly mimeType: AllowedImageMimeType;
    readonly ocrText: string;
    readonly ocrStatus: string;
    readonly timeoutMs?: number;
  }): Promise<MessageAiAnalysisOutcome> {
    if (!this.provider.generateVisionStructuredJson) {
      return {
        ok: false,
        status: "unavailable",
        reason: "Configured AI provider does not support vision analysis.",
      };
    }

    const response = await this.provider.generateVisionStructuredJson({
      systemInstruction: IMAGE_ANALYSIS_SYSTEM_INSTRUCTION,
      userPrompt: buildUntrustedImagePrompt(params.ocrText, params.ocrStatus),
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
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
        reason: "Gemini Vision returned malformed JSON.",
      };
    }

    const validated = geminiStructuredOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        status: "invalid_response",
        reason: "Gemini Vision response failed structured schema validation.",
      };
    }

    return {
      ok: true,
      data: validated.data,
      model: response.model,
    };
  }
}

export const imageAiService = new ImageAiService();
