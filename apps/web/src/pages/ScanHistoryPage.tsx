import type {
  DetectionRiskLevel,
  PersistedScanRecord,
  PersistedScanType,
} from "@scamshield/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Filter, History, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { deleteScanById, getScanHistory } from "@/lib/api-client";
import { CHANNEL_META } from "@/lib/channel-meta";
import { cn } from "@/lib/utils";

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ScanHistoryPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [scanType, setScanType] = useState<"all" | PersistedScanType>("all");
  const [riskLevel, setRiskLevel] = useState<"all" | DetectionRiskLevel>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [selectedId, setSelectedId] = useState<string>("");

  const historyQuery = useQuery({
    queryKey: ["scans", { page, scanType, riskLevel, sortOrder }],
    queryFn: () =>
      getScanHistory({
        page,
        limit: 10,
        ...(scanType !== "all" ? { scanType } : {}),
        ...(riskLevel !== "all" ? { riskLevel } : {}),
        sortOrder,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteScanById,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["scans"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });

  const items = historyQuery.data?.items ?? [];
  const pagination = historyQuery.data?.pagination;
  const activeRecord: PersistedScanRecord | undefined =
    items.find((item) => item.id === selectedId) ?? items[0];

  function resetFilters() {
    setPage(1);
    setScanType("all");
    setRiskLevel("all");
    setSortOrder("desc");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scan History"
        description="Your persisted scam detection evaluations stored securely in MongoDB Atlas."
        badge="Authenticated History"
        badgeVariant="success"
      />

      <DashboardCard
        title="Filter Controls"
        description="Filter your scan records by channel, risk level, and sort order."
        icon={<Filter className="h-4 w-4" aria-hidden="true" />}
        headerAction={
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
            Reset Filters
          </Button>
        }
      >
        <div className="grid gap-3 md:grid-cols-3">
          <Select
            aria-label="Filter by scan type"
            value={scanType}
            onChange={(e) => {
              setPage(1);
              setScanType(e.target.value as "all" | PersistedScanType);
            }}
          >
            <option value="all">All Scan Types</option>
            <option value="message">Message Scanner</option>
            <option value="url">URL Scanner</option>
            <option value="email">Email Analyzer</option>
            <option value="image">Screenshot Analyzer</option>
          </Select>

          <Select
            aria-label="Filter by risk level"
            value={riskLevel}
            onChange={(e) => {
              setPage(1);
              setRiskLevel(e.target.value as "all" | DetectionRiskLevel);
            }}
          >
            <option value="all">All Risk Levels</option>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </Select>

          <Select
            aria-label="Sort by date"
            value={sortOrder}
            onChange={(e) => {
              setPage(1);
              setSortOrder(e.target.value as "asc" | "desc");
            }}
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </Select>
        </div>
      </DashboardCard>

      {historyQuery.isLoading ? (
        <LoadingState label="Loading your scan history..." />
      ) : historyQuery.isError ? (
        <ErrorState
          title="Unable to Load Scan History"
          message={
            historyQuery.error instanceof Error
              ? historyQuery.error.message
              : "Failed to load scan records."
          }
          onRetry={() => void historyQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" aria-hidden="true" />}
          title="No Saved Scan Records"
          description="No persisted scans matched your current filters. Run any scanner while signed in to record evaluations."
          action={
            <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <DashboardCard
            title={`Saved Scans (${pagination?.totalItems ?? items.length})`}
            description="Select an entry to inspect indicators or delete it."
            icon={<History className="h-4 w-4" aria-hidden="true" />}
            className="lg:col-span-3"
          >
            <div className="space-y-2.5">
              {items.map((record) => {
                const channelKey = record.scanType === "image" ? "screenshot" : record.scanType;
                const meta = CHANNEL_META[channelKey];
                const Icon = meta.icon;
                const isSelected = activeRecord?.id === record.id;

                return (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => setSelectedId(record.id)}
                    className={cn(
                      "w-full rounded-lg border p-3.5 text-left transition-colors",
                      isSelected
                        ? "border-border-accent bg-cyber-cyan/10"
                        : "border-border bg-surface hover:border-border-accent/50 hover:bg-surface-elevated",
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-elevated text-cyber-cyan">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {meta.label}
                          </p>
                          <p className="font-mono text-[11px] text-foreground-muted">
                            Score: {record.riskScore}/100 · {record.analysisMode}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          record.riskLevel === "CRITICAL"
                            ? "danger"
                            : record.riskLevel === "HIGH" || record.riskLevel === "MEDIUM"
                              ? "warning"
                              : "success"
                        }
                        className="font-mono text-[10px]"
                      >
                        {record.riskLevel}
                      </Badge>
                    </div>

                    <p className="mt-2 truncate text-xs text-foreground-secondary">
                      {record.summary}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-foreground-muted">
                      <span>{record.classification}</span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {formatDateTime(record.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="font-mono text-foreground-secondary">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </DashboardCard>

          <DashboardCard
            title="Scan Details"
            description="Persisted summary, indicators, and safety recommendations."
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            className="lg:col-span-2"
            headerAction={
              activeRecord ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(activeRecord.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
              ) : undefined
            }
          >
            {activeRecord ? (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-cyber-cyan">{activeRecord.id}</p>
                    <h4 className="mt-0.5 text-base font-semibold text-foreground">
                      Score {activeRecord.riskScore}/100 ({activeRecord.riskLevel})
                    </h4>
                  </div>
                </div>

                <p className="leading-relaxed text-foreground">{activeRecord.summary}</p>
                <p className="leading-relaxed text-foreground-secondary">
                  {activeRecord.explanation}
                </p>

                <div className="border-t border-border pt-3">
                  <p className="font-semibold uppercase tracking-wider text-foreground-secondary">
                    Detected Indicators ({activeRecord.detectedIndicators.length})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-foreground-secondary">
                    {activeRecord.detectedIndicators.map((ind, idx) => (
                      <li key={`${ind.ruleId}-${idx}`} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyber-amber" />
                        <span>
                          <strong className="text-foreground">{ind.title}:</strong> {ind.explanation}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-border pt-3">
                  <p className="font-semibold uppercase tracking-wider text-foreground-secondary">
                    Recommended Actions
                  </p>
                  <ul className="mt-2 space-y-1.5 text-foreground-secondary">
                    {activeRecord.recommendations.map((rec) => (
                      <li key={rec} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyber-emerald" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </DashboardCard>
        </div>
      )}
    </div>
  );
}
