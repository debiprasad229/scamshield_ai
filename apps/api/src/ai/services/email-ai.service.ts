import { geminiStructuredOutputSchema, type EmailAnalyzeRequest } from "@scamshield/shared";
import type { ProcessedEmail } from "../../detection/emails/email-processor.js";
import {
  EMAIL_ANALYSIS_SYSTEM_INSTRUCTION,
  buildUntrustedEmailPrompt,
} from "../prompts/email-analysis.prompt.js";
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

export class EmailAiService {
  constructor(private readonly provider: AiJsonProvider = geminiProvider) {}

  async analyzeEmail(params: {
    readonly input: EmailAnalyzeRequest;
    readonly processed: ProcessedEmail;
    readonly timeoutMs?: number;
  }): Promise<MessageAiAnalysisOutcome> {
    const response = await this.provider.generateStructuredJson({
      systemInstruction: EMAIL_ANALYSIS_SYSTEM_INSTRUCTION,
      userPrompt: buildUntrustedEmailPrompt(params.input, params.processed),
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
        reason: "Gemini AI returned malformed JSON for email analysis.",
      };
    }

    const validated = geminiStructuredOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        status: "invalid_response",
        reason: "Gemini AI email response failed structured schema validation.",
      };
    }

    return {
      ok: true,
      data: validated.data,
      model: response.model,
    };
  }
}

export const emailAiService = new EmailAiService();
