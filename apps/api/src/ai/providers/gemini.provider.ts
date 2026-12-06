import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import type {
  AiJsonCompletionRequest,
  AiJsonProvider,
  AiProviderFailureStatus,
  AiProviderResponse,
  AiVisionCompletionRequest,
} from "../types/index.js";

function classifyProviderError(error: unknown): {
  status: AiProviderFailureStatus;
  reason: string;
} {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (error.name === "AbortError" || msg.includes("timed out") || msg.includes("timeout")) {
      return {
        status: "timeout",
        reason: "Gemini AI request timed out before completion.",
      };
    }
    if (msg.includes("429") || msg.includes("rate limit") || msg.includes("resource_exhausted") || msg.includes("quota")) {
      return {
        status: "rate_limited",
        reason: "Gemini AI rate limit or quota exceeded.",
      };
    }
    if (
      msg.includes("404") ||
      msg.includes("503") ||
      msg.includes("unavailable") ||
      msg.includes("not found") ||
      msg.includes("model")
    ) {
      return {
        status: "unavailable",
        reason: "Configured Gemini AI model is currently unavailable.",
      };
    }
  }

  return {
    status: "error",
    reason: "Gemini AI provider encountered an unexpected error.",
  };
}

export class GeminiProvider implements AiJsonProvider {
  private async executeWithTimeout(params: {
    contents: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["contents"];
    systemInstruction: string;
    timeoutMs?: number;
  }): Promise<AiProviderResponse> {
    if (!env.GEMINI_API_KEY) {
      return {
        ok: false,
        status: "unavailable",
        reason: "GEMINI_API_KEY is not configured on the server.",
      };
    }

    const timeoutMs = params.timeoutMs ?? env.GEMINI_TIMEOUT_MS;
    const model = env.GEMINI_MODEL;
    const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const apiPromise = client.models.generateContent({
        model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Gemini request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      });

      const response = await Promise.race([apiPromise, timeoutPromise]);
      const rawText = response.text?.trim();

      if (!rawText) {
        return {
          ok: false,
          status: "invalid_response",
          reason: "Gemini AI returned an empty response.",
        };
      }

      return {
        ok: true,
        rawText,
        model,
      };
    } catch (error) {
      const classified = classifyProviderError(error);
      return {
        ok: false,
        status: classified.status,
        reason: classified.reason,
      };
    } finally {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    }
  }

  async generateStructuredJson(request: AiJsonCompletionRequest): Promise<AiProviderResponse> {
    return this.executeWithTimeout({
      contents: request.userPrompt,
      systemInstruction: request.systemInstruction,
      ...(request.timeoutMs !== undefined ? { timeoutMs: request.timeoutMs } : {}),
    });
  }

  async generateVisionStructuredJson(
    request: AiVisionCompletionRequest,
  ): Promise<AiProviderResponse> {
    return this.executeWithTimeout({
      contents: [
        request.userPrompt,
        {
          inlineData: {
            data: request.imageBase64,
            mimeType: request.mimeType,
          },
        },
      ],
      systemInstruction: request.systemInstruction,
      ...(request.timeoutMs !== undefined ? { timeoutMs: request.timeoutMs } : {}),
    });
  }
}

export const geminiProvider = new GeminiProvider();
