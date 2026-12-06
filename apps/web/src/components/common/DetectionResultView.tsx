import type { DetectionResult, DetectionRiskLevel } from "@scamshield/shared";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const RISK_LEVEL_BADGE: Record<
  DetectionRiskLevel,
  { label: string; variant: NonNullable<BadgeProps["variant"]>; barColor: string }
> = {
  LOW: { label: "LOW RISK", variant: "success", barColor: "bg-cyber-emerald" },
  MEDIUM: { label: "MEDIUM RISK", variant: "warning", barColor: "bg-cyber-amber" },
  HIGH: { label: "HIGH RISK", variant: "warning", barColor: "bg-orange-500" },
  CRITICAL: { label: "CRITICAL RISK", variant: "danger", barColor: "bg-cyber-red" },
};

export function DetectionResultView({ result }: { result: DetectionResult }) {
  const riskMeta = RISK_LEVEL_BADGE[result.riskLevel];

  return (
    <div className="space-y-5">
      {/* Fallback Warning Banner */}
      {result.fallbackUsed ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-cyber-amber/40 bg-cyber-amber/10 px-3.5 py-3 text-xs text-foreground-secondary"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-cyber-amber"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-foreground">
              Deterministic Fallback Analysis Active
            </p>
            <p className="mt-0.5">
              {result.fallbackReason ??
                "Gemini AI contextual analysis was unavailable; results below come from deterministic heuristic rules only."}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/5 px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 font-medium text-cyber-cyan">
            <Bot className="h-4 w-4" aria-hidden="true" />
            Hybrid Analysis (Deterministic + Gemini AI)
          </span>
          <Badge variant="default" className="font-mono text-[10px]">
            AI COMPLETED
          </Badge>
        </div>
      )}

      {/* Score & Level Card */}
      {result.persisted ? (
        <div className="flex items-center justify-between rounded-md border border-cyber-emerald/30 bg-cyber-emerald/5 px-3 py-2 text-xs text-cyber-emerald">
          <span>Saved to your scan history</span>
          {result.scanId ? (
            <span className="font-mono text-[11px]">ID: {result.scanId}</span>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-foreground-secondary">
              Heuristic Risk Score
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-foreground">
                {result.riskScore}
              </span>
              <span className="font-mono text-sm text-foreground-muted">/ 100</span>
            </div>
          </div>
          <Badge variant={riskMeta.variant} className="font-mono">
            {riskMeta.label}
          </Badge>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
          <div
            className={cn("h-full transition-all duration-300", riskMeta.barColor)}
            style={{ width: `${Math.max(4, result.riskScore)}%` }}
          />
        </div>

        <p className="mt-2.5 text-[11px] leading-relaxed text-foreground-muted">
          Heuristic indicator score (not a calibrated fraud probability). A low score does not
          guarantee safety—always verify sensitive requests independently.
        </p>
      </div>

      {/* Plain-language Summary */}
      <div className="space-y-1.5 rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
          {result.riskLevel === "LOW" ? (
            <ShieldCheck className="h-4 w-4 text-cyber-emerald" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-cyber-amber" aria-hidden="true" />
          )}
          <span>Assessment Summary</span>
        </div>
        <p className="text-sm leading-relaxed text-foreground">{result.summary}</p>
        <p className="pt-1 text-xs leading-relaxed text-foreground-secondary">
          {result.explanation}
        </p>
      </div>

      {/* Detected Indicators & Evidence */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
          Detected Indicators ({result.detectedIndicators.length})
        </p>
        {result.detectedIndicators.length === 0 ? (
          <div className="rounded-md border border-border bg-surface px-3.5 py-3 text-xs text-foreground-secondary">
            No suspicious indicators were flagged in this message.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {result.detectedIndicators.map((indicator, idx) => (
              <li
                key={`${indicator.ruleId}-${idx}`}
                className="rounded-md border border-border bg-surface p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{indicator.title}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="neutral" className="font-mono text-[10px]">
                      {indicator.source === "gemini" ? (
                        <span className="inline-flex items-center gap-1">
                          <Bot className="h-2.5 w-2.5 text-cyber-cyan" aria-hidden="true" />
                          Gemini AI
                        </span>
                      ) : indicator.source === "reputation" ? (
                        <span className="inline-flex items-center gap-1">
                          <ShieldAlert className="h-2.5 w-2.5 text-cyber-red" aria-hidden="true" />
                          Reputation
                        </span>
                      ) : indicator.source === "ocr" ? (
                        <span className="inline-flex items-center gap-1">
                          <Cpu className="h-2.5 w-2.5 text-cyber-amber" aria-hidden="true" />
                          OCR
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Cpu className="h-2.5 w-2.5 text-cyber-blue" aria-hidden="true" />
                          Rule {indicator.ruleId}
                        </span>
                      )}
                    </Badge>
                    <Badge
                      variant={
                        indicator.severity === "critical"
                          ? "danger"
                          : indicator.severity === "high" || indicator.severity === "medium"
                            ? "warning"
                            : "secondary"
                      }
                      className="font-mono text-[10px] uppercase"
                    >
                      {indicator.severity}
                    </Badge>
                  </div>
                </div>
                <p className="mt-1.5 text-foreground-secondary">{indicator.explanation}</p>
                <p className="mt-2 rounded border border-border bg-canvas/70 px-2.5 py-1.5 font-mono text-[11px] text-cyber-cyan/90 break-words">
                  &ldquo;{indicator.evidenceText}&rdquo;
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Recommendations */}
      <div className="space-y-2 rounded-lg border border-border bg-surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
          Recommended Safety Actions
        </p>
        <ul className="space-y-2 text-xs text-foreground-secondary">
          {result.recommendations.map((rec) => (
            <li key={rec} className="flex items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyber-emerald"
                aria-hidden="true"
              />
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
