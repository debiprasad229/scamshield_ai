import type { NormalizedTextInput } from "../types/index.js";
import { extractUrlsFromText } from "./url-extractor.js";

const ZERO_WIDTH_REGEX = /[\u200B-\u200D\u2060\uFEFF]/g;
const MULTI_WHITESPACE_REGEX = /\s+/g;

/**
 * Normalizes untrusted input text using NFKC and zero-width stripping while
 * preserving readable evidence slices and never executing input.
 */
export function normalizeTextInput(rawInput: string): NormalizedTextInput {
  const stripped = rawInput.replace(ZERO_WIDTH_REGEX, "");
  const nfkc = stripped.normalize("NFKC");
  const normalized = nfkc.replace(MULTI_WHITESPACE_REGEX, " ").trim();
  const lowercased = normalized.toLowerCase();
  const extractedUrls = extractUrlsFromText(normalized);

  return {
    raw: rawInput,
    normalized,
    lowercased,
    extractedUrls,
  };
}
