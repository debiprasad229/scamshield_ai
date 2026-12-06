import type {
  AiAnalysisStatus,
  AllowedImageMimeType,
  GeminiStructuredOutput,
} from "@scamshield/shared";

export interface AiJsonCompletionRequest {
  readonly systemInstruction: string;
  readonly userPrompt: string;
  readonly timeoutMs?: number;
}

export interface AiVisionCompletionRequest {
  readonly systemInstruction: string;
  readonly userPrompt: string;
  readonly imageBase64: string;
  readonly mimeType: AllowedImageMimeType;
  readonly timeoutMs?: number;
}

export type AiProviderFailureStatus = Exclude<AiAnalysisStatus, "completed">;

export type AiProviderResponse =
  | {
      readonly ok: true;
      readonly rawText: string;
      readonly model: string;
    }
  | {
      readonly ok: false;
      readonly status: AiProviderFailureStatus;
      readonly reason: string;
    };

export interface AiJsonProvider {
  generateStructuredJson(request: AiJsonCompletionRequest): Promise<AiProviderResponse>;
  generateVisionStructuredJson?(
    request: AiVisionCompletionRequest,
  ): Promise<AiProviderResponse>;
}

export type MessageAiAnalysisOutcome =
  | {
      readonly ok: true;
      readonly data: GeminiStructuredOutput;
      readonly model: string;
    }
  | {
      readonly ok: false;
      readonly status: AiProviderFailureStatus;
      readonly reason: string;
    };
