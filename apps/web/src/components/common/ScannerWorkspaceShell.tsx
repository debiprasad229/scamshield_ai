import type * as React from "react";
import { CheckCircle2, Cpu, ShieldCheck } from "lucide-react";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ScannerPreviewSummary, ScannerUiStatus } from "@/hooks/use-scanner-preview";

export interface ScannerWorkspaceShellProps {
  title: string;
  description: string;
  channelLabel: string;
  plannedEndpoint: string;
  acceptedInputs: readonly string[];
  plannedCapabilities: readonly string[];
  icon: React.ReactNode;
  uiStatus: ScannerUiStatus;
  errorMessage: string;
  previewSummary: ScannerPreviewSummary | null;
  onResetState: () => void;
  onSimulateErrorState: () => void;
  children: React.ReactNode;
}

/**
 * Shared Phase 2 workspace shell for all 4 scanner channels.
 * Handles Empty, Loading, Success (validated payload preview), and Error UI states
 * without performing real or fabricated AI scam detection.
 */
export function ScannerWorkspaceShell({
  title,
  description,
  channelLabel,
  plannedEndpoint,
  acceptedInputs,
  plannedCapabilities,
  icon,
  uiStatus,
  errorMessage,
  previewSummary,
  onResetState,
  onSimulateErrorState,
  children,
}: ScannerWorkspaceShellProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge="UI Validation Ready · AI Pending"
        badgeVariant="secondary"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onSimulateErrorState}>
              Preview Error State
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onResetState}>
              Reset
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard
          title={`${channelLabel} Input Interface`}
          description="Client-side Zod validation & Phase 3 request preparation."
          icon={icon}
          className="lg:col-span-2"
          headerAction={
            <Badge variant="neutral" className="font-mono">
              {plannedEndpoint}
            </Badge>
          }
        >
          {children}
        </DashboardCard>

        <div className="space-y-6">
          <DashboardCard
            title="Pipeline UI State"
            description="Current input validation & readiness state."
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            headerAction={
              <Badge
                variant={
                  uiStatus === "success"
                    ? "success"
                    : uiStatus === "error"
                      ? "danger"
                      : uiStatus === "loading"
                        ? "warning"
                        : "neutral"
                }
                className="font-mono uppercase"
              >
                {uiStatus}
              </Badge>
            }
          >
            {uiStatus === "empty" ? (
              <EmptyState
                title={`Awaiting ${channelLabel} Input`}
                description="Enter or load sample input on the left and run validation to preview the request state."
              />
            ) : null}

            {uiStatus === "loading" ? (
              <LoadingState
                label="Validating payload..."
                detail={`Checking schema rules before Phase 3 dispatch to ${plannedEndpoint}.`}
              />
            ) : null}

            {uiStatus === "error" ? (
              <ErrorState
                title="Validation or Preview Error"
                message={errorMessage}
                onRetry={onResetState}
              />
            ) : null}

            {uiStatus === "success" && previewSummary ? (
              <div className="space-y-4 rounded-lg border border-cyber-emerald/35 bg-cyber-emerald/5 p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-cyber-emerald"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {previewSummary.summaryLabel}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-secondary">
                      Input passed client-side validation. Live Gemini AI scoring activates in
                      Phase 4.
                    </p>
                  </div>
                </div>

                <dl className="space-y-2 border-t border-border pt-3 text-xs">
                  {previewSummary.details.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2">
                      <dt className="text-foreground-secondary">{row.label}</dt>
                      <dd className="truncate font-mono text-foreground">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </DashboardCard>

          <DashboardCard
            title="Channel Specification"
            description="Supported inputs and planned outputs."
            icon={<Cpu className="h-4 w-4" aria-hidden="true" />}
          >
            <div className="space-y-4 text-xs">
              <div>
                <p className="font-semibold uppercase tracking-wider text-foreground-secondary">
                  Accepted Artifacts
                </p>
                <ul className="mt-2 space-y-1.5 text-foreground-secondary">
                  {acceptedInputs.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyber-cyan" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-border pt-3">
                <p className="font-semibold uppercase tracking-wider text-foreground-secondary">
                  Planned AI Outputs
                </p>
                <ul className="mt-2 space-y-1.5 text-foreground-secondary">
                  {plannedCapabilities.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyber-blue" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
