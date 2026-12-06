import type { ImageAnalysisResult, OcrStatus } from "@scamshield/shared";
import { FileSearch, Info } from "lucide-react";
import { DetectionResultView } from "@/components/common/DetectionResultView";
import { Badge, type BadgeProps } from "@/components/ui/badge";

const OCR_BADGE: Record<
  OcrStatus,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  completed: { label: "OCR COMPLETED", variant: "success" },
  low_confidence: { label: "LOW CONFIDENCE", variant: "warning" },
  empty: { label: "NO TEXT FOUND", variant: "neutral" },
  timeout: { label: "OCR TIMED OUT", variant: "warning" },
  error: { label: "OCR ERROR", variant: "danger" },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImageAnalysisResultView({ result }: { result: ImageAnalysisResult }) {
  const { imageMeta } = result;
  const { ocr } = imageMeta;
  const ocrBadge = OCR_BADGE[ocr.status];

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-lg border border-cyber-blue/30 bg-cyber-blue/5 px-3.5 py-2.5 text-xs text-foreground-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyber-blue" aria-hidden="true" />
        <p>
          A screenshot never proves that a financial transaction occurred or that a receipt is
          genuine. Always verify balances directly inside official banking or payment apps.
        </p>
      </div>

      {/* OCR & File Metadata */}
      <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
            <FileSearch className="h-4 w-4 text-cyber-cyan" aria-hidden="true" />
            OCR Extraction & File Metadata
          </span>
          <Badge variant={ocrBadge.variant} className="font-mono text-[10px]">
            {ocrBadge.label}
          </Badge>
        </div>

        <dl className="grid gap-2 text-xs sm:grid-cols-3">
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">File</dt>
            <dd className="mt-0.5 truncate font-mono text-foreground">{imageMeta.originalName}</dd>
          </div>
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">Format & Size</dt>
            <dd className="mt-0.5 font-mono text-foreground">
              {imageMeta.mimeType} · {formatBytes(imageMeta.sizeBytes)}
            </dd>
          </div>
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">OCR Confidence</dt>
            <dd className="mt-0.5 font-mono text-foreground">
              {ocr.confidence !== undefined ? `${ocr.confidence}%` : "N/A"} ({ocr.charCount} chars)
            </dd>
          </div>
        </dl>

        {ocr.reason ? (
          <p className="text-xs text-foreground-secondary">{ocr.reason}</p>
        ) : null}

        {ocr.textPreview ? (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
              Extracted Text Preview (Untrusted)
            </p>
            <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words rounded border border-border bg-canvas/70 p-2.5 font-mono text-[11px] text-foreground-secondary">
              {ocr.textPreview}
            </pre>
          </div>
        ) : null}
      </div>

      <DetectionResultView result={result} />
    </div>
  );
}
