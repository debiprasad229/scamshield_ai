import type { EmailAnalysisResult, EmailAuthStatus } from "@scamshield/shared";
import { MailCheck, ShieldAlert } from "lucide-react";
import { DetectionResultView } from "@/components/common/DetectionResultView";
import { Badge, type BadgeProps } from "@/components/ui/badge";

const AUTH_BADGE: Record<
  EmailAuthStatus,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  pass: { label: "PASS", variant: "success" },
  fail: { label: "FAIL", variant: "danger" },
  softfail: { label: "SOFTFAIL", variant: "warning" },
  none: { label: "NONE", variant: "neutral" },
  missing: { label: "MISSING", variant: "neutral" },
};

export function EmailAnalysisResultView({ result }: { result: EmailAnalysisResult }) {
  const { emailMeta } = result;
  const { authSummary } = emailMeta;

  return (
    <div className="space-y-5">
      {/* Sender & Authentication Overview */}
      <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
            <MailCheck className="h-4 w-4 text-cyber-cyan" aria-hidden="true" />
            Sender & Header Telemetry
          </span>
          {emailMeta.hasSenderReplyToMismatch ? (
            <Badge variant="danger" className="font-mono text-[10px]">
              REPLY-TO MISMATCH
            </Badge>
          ) : null}
        </div>

        <dl className="grid gap-2 text-xs sm:grid-cols-2">
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">Sender Email</dt>
            <dd className="mt-0.5 truncate font-mono text-foreground">{emailMeta.senderEmail}</dd>
          </div>
          <div className="rounded border border-border bg-canvas/60 px-3 py-2">
            <dt className="text-foreground-muted">Extracted Links</dt>
            <dd className="mt-0.5 font-mono text-foreground">{emailMeta.extractedUrlCount}</dd>
          </div>
          {emailMeta.displayName ? (
            <div className="rounded border border-border bg-canvas/60 px-3 py-2">
              <dt className="text-foreground-muted">Display Name</dt>
              <dd className="mt-0.5 truncate text-foreground">{emailMeta.displayName}</dd>
            </div>
          ) : null}
          {emailMeta.replyTo ? (
            <div className="rounded border border-border bg-canvas/60 px-3 py-2">
              <dt className="text-foreground-muted">Reply-To</dt>
              <dd className="mt-0.5 truncate font-mono text-foreground">{emailMeta.replyTo}</dd>
            </div>
          ) : null}
        </dl>

        <div className="border-t border-border pt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
              <ShieldAlert className="h-3.5 w-3.5 text-cyber-blue" aria-hidden="true" />
              Authentication Headers:
            </span>
            {(["spf", "dkim", "dmarc"] as const).map((mech) => {
              const status = authSummary[mech];
              const badge = AUTH_BADGE[status];
              return (
                <Badge key={mech} variant={badge.variant} className="font-mono text-[10px]">
                  {mech.toUpperCase()}: {badge.label}
                </Badge>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-foreground-secondary">{authSummary.summary}</p>
        </div>
      </div>

      <DetectionResultView result={result} />
    </div>
  );
}
