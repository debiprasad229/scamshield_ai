import { useCallback, useEffect, useRef, useState } from "react";

export type ScannerUiStatus = "empty" | "loading" | "success" | "error";

export interface ScannerPreviewSummary {
  readonly summaryLabel: string;
  readonly details: readonly { label: string; value: string }[];
}

export function useScannerPreview() {
  const [status, setStatus] = useState<ScannerUiStatus>("empty");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [previewSummary, setPreviewSummary] = useState<ScannerPreviewSummary | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  const reset = useCallback(() => {
    clearPendingTimer();
    setStatus("empty");
    setErrorMessage("");
    setPreviewSummary(null);
  }, [clearPendingTimer]);

  const triggerError = useCallback(
    (message: string) => {
      clearPendingTimer();
      setPreviewSummary(null);
      setErrorMessage(message);
      setStatus("error");
    },
    [clearPendingTimer],
  );

  const runValidatedPreview = useCallback(
    (summary: ScannerPreviewSummary) => {
      clearPendingTimer();
      setErrorMessage("");
      setStatus("loading");
      timerRef.current = window.setTimeout(() => {
        setPreviewSummary(summary);
        setStatus("success");
        timerRef.current = null;
      }, 450);
    },
    [clearPendingTimer],
  );

  return {
    status,
    errorMessage,
    previewSummary,
    reset,
    triggerError,
    runValidatedPreview,
  };
}
