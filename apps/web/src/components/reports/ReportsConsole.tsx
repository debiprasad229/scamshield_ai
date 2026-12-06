import {
  REPORT_CATEGORIES,
  REPORT_CHANNELS,
  REPORT_STATUSES,
  createScamReportRequestSchema,
  type CreateScamReportRequest,
  type PaginationMeta,
  type ReportCategory,
  type ReportChannel,
  type ReportStatus,
  type ScamReportRecord,
} from "@scamshield/shared";
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Info,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  phishing: "Phishing",
  payment_fraud: "UPI / Payment Fraud",
  job_fraud: "Job Fraud",
  impersonation: "Impersonation",
  investment_fraud: "Investment Fraud",
  otp_scam: "OTP Scam",
  fake_website: "Fake Website",
  other: "Other",
};

const REPORT_CHANNEL_LABELS: Record<ReportChannel, string> = {
  sms: "SMS / Text",
  email: "Email",
  website: "Website",
  messaging_app: "Messaging App",
  phone_call: "Phone Call",
  social_media: "Social Media",
  other: "Other",
};

const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
};

export interface ReportsConsoleProps {
  reports: ScamReportRecord[];
  pagination?: PaginationMeta;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  isSubmitting: boolean;
  submitError?: string;
  lastCreatedReport: ScamReportRecord | null;
  deletingId: string | null;
  categoryFilter: "all" | ReportCategory;
  statusFilter: "all" | ReportStatus;
  onCategoryFilterChange: (value: "all" | ReportCategory) => void;
  onStatusFilterChange: (value: "all" | ReportStatus) => void;
  onPageChange: (nextPage: number) => void;
  onSubmitReport: (payload: CreateScamReportRequest) => void;
  onDeleteReport: (id: string) => void;
  onRetry?: () => void;
}

export function ReportsConsole({
  reports,
  pagination,
  isLoading,
  isError,
  errorMessage,
  isSubmitting,
  submitError,
  lastCreatedReport,
  deletingId,
  categoryFilter,
  statusFilter,
  onCategoryFilterChange,
  onStatusFilterChange,
  onPageChange,
  onSubmitReport,
  onDeleteReport,
  onRetry,
}: ReportsConsoleProps) {
  const [category, setCategory] = useState<ReportCategory>("phishing");
  const [channel, setChannel] = useState<"" | ReportChannel>("");
  const [title, setTitle] = useState("");
  const [suspiciousUrl, setSuspiciousUrl] = useState("");
  const [description, setDescription] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const activeReport =
    reports.find((r) => r.id === selectedReportId) ?? (reports.length > 0 ? reports[0] : null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = createScamReportRequestSchema.safeParse({
      category,
      title,
      description,
      suspiciousUrl: suspiciousUrl.trim() ? suspiciousUrl.trim() : undefined,
      channel: channel || undefined,
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Please check the report fields.");
      return;
    }

    setValidationError(null);
    onSubmitReport(parsed.data);
    setTitle("");
    setSuspiciousUrl("");
    setDescription("");
    setChannel("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scam Incident Reporting"
        description="Log suspicious messages, websites, or fraud attempts to your personal ScamShield AI incident log."
        badge="Authenticated Log"
        badgeVariant="secondary"
      />

      <div className="grid gap-4 md:grid-cols-2">
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-cyber-amber/40 bg-cyber-amber/10 px-4 py-3 text-xs text-foreground-secondary"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-cyber-amber" aria-hidden="true" />
          <div>
            <p className="font-semibold text-foreground">Do Not Submit Sensitive Credentials</p>
            <p className="mt-0.5">
              Never enter passwords, OTPs, PINs, CVVs, or payment card numbers. Automated server-side
              redaction masks common patterns as a safeguard, but cannot guarantee catching every
              sensitive format.
            </p>
          </div>
        </div>

        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-cyber-cyan/35 bg-cyber-cyan/5 px-4 py-3 text-xs text-foreground-secondary"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyber-cyan" aria-hidden="true" />
          <div>
            <p className="font-semibold text-foreground">Personal Incident Log Only</p>
            <p className="mt-0.5">
              Reports are stored privately in your ScamShield AI account for personal tracking.
              ScamShield AI is not a government authority and does not forward reports to law
              enforcement.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <DashboardCard
          title="Submit Incident Report"
          description="Provide clear details about the suspicious encounter."
          icon={<FileWarning className="h-4 w-4" aria-hidden="true" />}
          className="lg:col-span-5"
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="report-category"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Scam Category <span className="text-cyber-red">*</span>
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs text-foreground focus:border-cyber-cyan focus:outline-none"
                >
                  {REPORT_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {REPORT_CATEGORY_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="report-channel"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Channel (Optional)
                </label>
                <select
                  id="report-channel"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as "" | ReportChannel)}
                  className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs text-foreground focus:border-cyber-cyan focus:outline-none"
                >
                  <option value="">Select channel</option>
                  {REPORT_CHANNELS.map((item) => (
                    <option key={item} value={item}>
                      {REPORT_CHANNEL_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-title" className="text-xs font-medium text-foreground-secondary">
                Incident Summary Title <span className="text-cyber-red">*</span>
              </label>
              <Input
                id="report-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="e.g. Spoofed bank SMS requesting account verification"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-url" className="text-xs font-medium text-foreground-secondary">
                Suspicious URL (Optional, HTTP/HTTPS only)
              </label>
              <Input
                id="report-url"
                value={suspiciousUrl}
                onChange={(e) => setSuspiciousUrl(e.target.value)}
                maxLength={500}
                placeholder="https://suspicious-example.invalid/login"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="report-description"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Incident Description <span className="text-cyber-red">*</span>
                </label>
                <span className="font-mono text-[11px] text-foreground-muted">
                  {description.length} / 2000
                </span>
              </div>
              <Textarea
                id="report-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Describe what happened without including passwords, OTPs, or card numbers."
              />
            </div>

            {validationError ? (
              <p role="alert" className="text-xs text-cyber-red">
                {validationError}
              </p>
            ) : null}

            {submitError ? (
              <p role="alert" className="text-xs text-cyber-red">
                {submitError}
              </p>
            ) : null}

            {lastCreatedReport ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-md border border-cyber-emerald/40 bg-cyber-emerald/10 px-3 py-2.5 text-xs text-foreground"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-cyber-emerald"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">Report Saved</p>
                  <p className="mt-0.5 font-mono text-[11px] text-cyber-emerald">
                    Reference ID: {lastCreatedReport.referenceId}
                  </p>
                </div>
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Submitting Report..." : "Save Incident Report"}
            </Button>
          </form>
        </DashboardCard>

        <div className="space-y-4 lg:col-span-7">
          <DashboardCard
            title="My Reports"
            description="Only reports created by your authenticated account appear here."
            icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
            headerAction={
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Filter reports by category"
                  value={categoryFilter}
                  onChange={(e) => onCategoryFilterChange(e.target.value as "all" | ReportCategory)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground focus:border-cyber-cyan focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {REPORT_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {REPORT_CATEGORY_LABELS[item]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter reports by status"
                  value={statusFilter}
                  onChange={(e) => onStatusFilterChange(e.target.value as "all" | ReportStatus)}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground focus:border-cyber-cyan focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  {REPORT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {REPORT_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>
            }
          >
            {isLoading ? (
              <LoadingState label="Loading My Reports" detail="Retrieving your saved reports..." />
            ) : isError ? (
              <ErrorState
                title="Unable to Load Reports"
                message={errorMessage ?? "Could not fetch your scam reports."}
                onRetry={onRetry}
              />
            ) : reports.length === 0 ? (
              <EmptyState
                title="No Reports Found"
                description="You have not logged any scam incident reports matching the current filters."
              />
            ) : (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {reports.map((report) => {
                    const isSelected = activeReport?.id === report.id;
                    return (
                      <div
                        key={report.id}
                        className={cn(
                          "rounded-lg border p-3.5 transition-colors",
                          isSelected
                            ? "border-cyber-cyan bg-cyber-cyan/10"
                            : "border-border bg-surface hover:border-border-accent/50",
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedReportId(report.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-cyber-cyan">
                                {report.referenceId}
                              </span>
                              <Badge variant="neutral">
                                {REPORT_CATEGORY_LABELS[report.category]}
                              </Badge>
                              <Badge variant="secondary">
                                {REPORT_STATUS_LABELS[report.status]}
                              </Badge>
                            </div>
                            <p className="mt-1.5 text-sm font-medium text-foreground">
                              {report.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-foreground-muted">
                              Logged {new Date(report.createdAt).toLocaleString()}
                            </p>
                          </button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete report ${report.referenceId}`}
                            disabled={deletingId === report.id}
                            onClick={() => onDeleteReport(report.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-cyber-red" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeReport ? (
                  <div className="rounded-lg border border-border bg-surface-elevated/60 p-4 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-cyber-cyan">
                        {activeReport.referenceId}
                      </span>
                      <Badge variant="secondary">{REPORT_STATUS_LABELS[activeReport.status]}</Badge>
                    </div>
                    <p className="text-sm font-semibold text-foreground">{activeReport.title}</p>
                    <p className="whitespace-pre-wrap text-foreground-secondary">
                      {activeReport.description}
                    </p>
                    {activeReport.suspiciousUrl ? (
                      <div className="rounded border border-border bg-surface px-2.5 py-1.5">
                        <span className="text-[11px] text-foreground-muted">
                          Reported URL (non-clickable plain text):{" "}
                        </span>
                        <span className="break-all font-mono text-[11px] text-cyber-amber">
                          {activeReport.suspiciousUrl}
                        </span>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {pagination && pagination.totalPages > 1 ? (
                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="text-foreground-muted">
                      Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems}{" "}
                      total)
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasPrevPage}
                        onClick={() => onPageChange(pagination.page - 1)}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!pagination.hasNextPage}
                        onClick={() => onPageChange(pagination.page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
