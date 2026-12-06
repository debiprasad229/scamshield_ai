import type { ReputationStatus, UrlAnalysisResult } from "@scamshield/shared";
import { Globe, Shield } from "lucide-react";
import { DetectionResultView } from "@/components/common/DetectionResultView";
import { Badge, type BadgeProps } from "@/components/ui/badge";

const REPUTATION_BADGE: Record<
  ReputationStatus,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  clean: { label: "NO MATCH RETURNED", variant: "secondary" },
  flagged: { label: "THREAT FLAGGED", variant: "danger" },
  unavailable: { label: "UNAVAILABLE", variant: "neutral" },
  timeout: { label: "TIMED OUT", variant: "warning" },
  error: { label: "CHECK ERROR", variant: "warning" },
};

export function UrlAnalysisResultView({ result }: { result: UrlAnalysisResult }) {
  const { urlInfo, reputation } = result;
  const repBadge = REPUTATION_BADGE[reputation.status];

  const structuralFlags = [
    urlInfo.isIpHost ? "IP Host" : null,
    urlInfo.isShortener ? "URL Shortener" : null,
    urlInfo.isPunycode ? "Punycode (IDN)" : null,
    urlInfo.lookalikeTarget ? `Lookalike: ${urlInfo.lookalikeTarget}` : null,
    urlInfo.subdomainCount >= 3 ? `Deep Subdomains (${urlInfo.subdomainCount})` : null,
    ...urlInfo.suspiciousPathKeywords.map((kw) => `Path: /${kw}`),
    ...urlInfo.suspiciousQueryKeys.map((key) => `Query: ?${key}`),
  ].filter((item): item is string => item !== null);

  return (
    <div className="space-y-5">
      {/* Domain & URL Component Breakdown */}
      <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
            <Globe className="h-4 w-4 text-cyber-cyan" aria-hidden="true" />
            Domain & URL Structure
          </span>
          <Badge variant="neutral" className="font-mono uppercase">
            {urlInfo.protocol}
          </Badge>
        </div>

        <dl className="grid gap-2 text-xs sm:grid-cols-2">
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">Hostname</dt>
            <dd className="mt-0.5 truncate font-mono text-foreground">{urlInfo.hostname}</dd>
          </div>
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">Pathname</dt>
            <dd className="mt-0.5 truncate font-mono text-foreground">{urlInfo.pathname}</dd>
          </div>
          <div className="rounded border border-border bg-canvas/60 px-3 py-2 sm:col-span-2">
            <dt className="text-foreground-muted">Redacted URL (Query Values Masked)</dt>
            <dd className="mt-0.5 break-all font-mono text-[11px] text-cyber-cyan/90">
              {urlInfo.redactedUrl}
            </dd>
          </div>
        </dl>

        {structuralFlags.length > 0 ? (
          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
              Suspicious URL Components
            </p>
            <div className="flex flex-wrap gap-1.5">
              {structuralFlags.map((flag) => (
                <Badge key={flag} variant="warning" className="font-mono text-[10px]">
                  {flag}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Reputation Provider Status */}
      <div className="rounded-lg border border-border bg-surface p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
            <Shield className="h-4 w-4 text-cyber-blue" aria-hidden="true" />
            Reputation Check ({reputation.provider})
          </span>
          <Badge variant={repBadge.variant} className="font-mono text-[10px]">
            {repBadge.label}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-foreground-secondary">{reputation.summary}</p>
      </div>

      {/* Shared Hybrid Detection Result View */}
      <DetectionResultView result={result} />
    </div>
  );
}
