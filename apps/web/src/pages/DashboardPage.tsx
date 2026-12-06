import {
  Activity,
  AlertOctagon,
  ArrowRight,
  BarChart3,
  Blocks,
  PieChart as PieChartIcon,
  ScanSearch,
  Server,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DetectionRiskLevel, PersistedScanType } from "@scamshield/shared";
import { DashboardCard } from "@/components/common/DashboardCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiHealth, useApiIndex } from "@/hooks/use-api-health";
import { getDashboardStats } from "@/lib/api-client";
import { CHANNEL_META } from "@/lib/channel-meta";

const TOOLTIP_STYLE = {
  backgroundColor: "#0a101f",
  borderColor: "rgba(0, 229, 255, 0.35)",
  borderRadius: "8px",
  color: "#f1f5f9",
  fontSize: "12px",
};

const RISK_COLORS: Record<DetectionRiskLevel, string> = {
  LOW: "#10b981",
  MEDIUM: "#f59e0b",
  HIGH: "#fb923c",
  CRITICAL: "#ef4444",
};

const SCAN_TYPE_LABELS: Record<PersistedScanType, string> = {
  message: "Messages",
  url: "URLs",
  email: "Emails",
  image: "Screenshots",
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DashboardPage() {
  const healthQuery = useApiHealth();
  const indexQuery = useApiIndex();
  const statsQuery = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: getDashboardStats,
    retry: 1,
  });

  const stats = statsQuery.data;

  const kpiCards = [
    {
      label: "Total Scans",
      value: stats?.totalScans ?? 0,
      caption: "Saved across your account",
      icon: ScanSearch,
      tone: "text-cyber-cyan",
    },
    {
      label: "Threats Detected",
      value: stats?.threatsDetected ?? 0,
      caption: "Medium, high, and critical",
      icon: ShieldAlert,
      tone: "text-cyber-amber",
    },
    {
      label: "Low-Risk Scans",
      value: stats?.lowRiskScans ?? 0,
      caption: "Heuristic score 0–29",
      icon: ShieldCheck,
      tone: "text-cyber-emerald",
    },
    {
      label: "High & Critical",
      value: (stats?.highRiskScans ?? 0) + (stats?.criticalRiskScans ?? 0),
      caption: "Heuristic score 60–100",
      icon: AlertOctagon,
      tone: "text-cyber-red",
    },
  ] as const;

  const riskChartData = (stats?.riskDistribution ?? []).map((item) => ({
    label: item.riskLevel,
    count: item.count,
    color: RISK_COLORS[item.riskLevel],
  }));

  const typeChartData = (stats?.scanTypeDistribution ?? []).map((item) => ({
    label: SCAN_TYPE_LABELS[item.scanType],
    count: item.count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Operations Dashboard"
        description="Your live account scan statistics, threat distribution, and recent detection activity."
        badge="MongoDB Atlas Live"
        badgeVariant="success"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/history">View Scan History</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/scanner/message">
                Launch Scanner
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        }
      />

      {statsQuery.isLoading ? (
        <LoadingState label="Loading your dashboard statistics..." />
      ) : statsQuery.isError ? (
        <ErrorState
          title="Unable to Load Dashboard Statistics"
          message={
            statsQuery.error instanceof Error
              ? statsQuery.error.message
              : "Failed to fetch dashboard statistics from API."
          }
          onRetry={() => void statsQuery.refetch()}
        />
      ) : (
        <>
          <section
            aria-label="Dashboard summary metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="glass-panel rounded-lg p-5 shadow-glass transition-colors hover:border-border-accent/60"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wider text-foreground-secondary">
                      {card.label}
                    </p>
                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface-elevated">
                      <Icon className={`h-4 w-4 ${card.tone}`} aria-hidden="true" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="font-mono text-3xl font-semibold tracking-tight text-foreground">
                      {card.value}
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs text-foreground-muted">{card.caption}</p>
                </div>
              );
            })}
          </section>

          <DashboardCard
            title="Quick Scanner Actions"
            description="Jump directly into any ScamShield AI inspection workspace."
            icon={<ScanSearch className="h-4 w-4" aria-hidden="true" />}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(["message", "url", "email", "screenshot"] as const).map((channel) => {
                const meta = CHANNEL_META[channel];
                const Icon = meta.icon;
                return (
                  <Link
                    key={channel}
                    to={meta.route}
                    className="group flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3 text-sm transition-colors hover:border-border-accent hover:bg-surface-elevated"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-foreground">
                      <Icon className="h-4 w-4 text-cyber-cyan" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-foreground-muted transition-transform group-hover:translate-x-0.5 group-hover:text-cyber-cyan"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </DashboardCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <DashboardCard
              title="Risk Distribution"
              description="Breakdown of your saved scans by risk level"
              icon={<PieChartIcon className="h-4 w-4" aria-hidden="true" />}
            >
              {stats?.totalScans === 0 ? (
                <EmptyState
                  title="No Scans Recorded Yet"
                  description="Run a Message, URL, Email, or Screenshot scan to populate your risk distribution chart."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={riskChartData}
                      margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        cursor={{ fill: "rgba(148,163,184,0.08)" }}
                      />
                      <Bar dataKey="count" name="Scans" radius={[6, 6, 0, 0]}>
                        {riskChartData.map((entry) => (
                          <Cell key={entry.label} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </DashboardCard>

            <DashboardCard
              title="Scan Type Distribution"
              description="Evaluation volume across your four detection channels"
              icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
            >
              {stats?.totalScans === 0 ? (
                <EmptyState
                  title="No Channel Activity Yet"
                  description="Your completed scans across Message, URL, Email, and Screenshot analyzers will appear here."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={typeChartData}
                      margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        cursor={{ fill: "rgba(0,229,255,0.08)" }}
                      />
                      <Bar dataKey="count" name="Scans" fill="#00e5ff" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </DashboardCard>
          </div>
        </>
      )}

      {/* Recent Activity + Backend Status */}
      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard
          title="Recent Scan Activity"
          description="Your latest persisted evaluations"
          className="lg:col-span-2"
          headerAction={
            <Link to="/history" className="text-xs font-medium text-cyber-cyan hover:underline">
              View All
            </Link>
          }
        >
          {!stats || stats.recentActivity.length === 0 ? (
            <EmptyState
              title="No Recent Activity"
              description="Run your first scan to see real-time detection summaries and risk scores here."
              action={
                <Button asChild size="sm">
                  <Link to="/scanner/message">Run First Scan</Link>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {stats.recentActivity.map((scan) => {
                const channelKey = scan.scanType === "image" ? "screenshot" : scan.scanType;
                const meta = CHANNEL_META[channelKey];
                const Icon = meta.icon;
                return (
                  <div
                    key={scan.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface-elevated text-cyber-cyan">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-medium text-foreground">
                            {meta.label}
                          </p>
                          <span className="font-mono text-[11px] text-foreground-muted">
                            {scan.riskScore}/100
                          </span>
                        </div>
                        <p className="truncate text-xs text-foreground-secondary">
                          {scan.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 pl-11 sm:pl-0">
                      <span className="font-mono text-[11px] text-foreground-muted">
                        {formatShortDate(scan.createdAt)}
                      </span>
                      <Badge
                        variant={
                          scan.riskLevel === "CRITICAL"
                            ? "danger"
                            : scan.riskLevel === "HIGH" || scan.riskLevel === "MEDIUM"
                              ? "warning"
                              : "success"
                        }
                        className="font-mono text-[10px]"
                      >
                        {scan.riskLevel}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DashboardCard>

        <div className="space-y-6">
          <DashboardCard
            title="Live Backend API Health"
            description="GET /api/v1/health"
            icon={<Server className="h-4 w-4" aria-hidden="true" />}
          >
            {healthQuery.isLoading ? (
              <LoadingState label="Querying API health..." />
            ) : healthQuery.isError ? (
              <ErrorState
                title="API Unreachable"
                message={
                  healthQuery.error instanceof Error
                    ? healthQuery.error.message
                    : "Unable to reach backend health endpoint."
                }
                onRetry={() => void healthQuery.refetch()}
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-md border border-cyber-emerald/30 bg-cyber-emerald/10 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-sm font-medium text-cyber-emerald">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                    <span>Connected</span>
                  </div>
                  <Badge variant="success" className="font-mono">
                    200 OK
                  </Badge>
                </div>
                <div className="rounded-md border border-border bg-surface px-3.5 py-2.5 font-mono text-xs text-foreground-secondary">
                  {healthQuery.data?.message}
                </div>
              </div>
            )}
          </DashboardCard>

          <DashboardCard
            title="API Module Readiness"
            description="Express v1 mounted routes"
            icon={<Blocks className="h-4 w-4" aria-hidden="true" />}
          >
            {indexQuery.isLoading ? (
              <LoadingState label="Loading modules..." />
            ) : indexQuery.isError ? (
              <ErrorState
                title="Modules Unavailable"
                message="Could not fetch /api/v1 module registry."
                onRetry={() => void indexQuery.refetch()}
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                {indexQuery.data?.modules.map((mod) => (
                  <Badge key={mod.module} variant="neutral" className="font-mono text-[11px]">
                    {mod.module}
                  </Badge>
                ))}
              </div>
            )}
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
