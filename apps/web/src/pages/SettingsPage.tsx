import {
  LogOut,
  Palette,
  RefreshCw,
  RotateCcw,
  Server,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";
import { DashboardCard } from "@/components/common/DashboardCard";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useApiHealth } from "@/hooks/use-api-health";
import { getResolvedApiEndpoint } from "@/lib/api-client";
import { useUiStore } from "@/stores/ui-store";

export function SettingsPage() {
  const { user, logout } = useAuth();
  const healthQuery = useApiHealth();
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const compactDensity = useUiStore((s) => s.compactDensity);
  const reducedMotion = useUiStore((s) => s.reducedMotion);
  const showSampleBadges = useUiStore((s) => s.showSampleBadges);
  const accentPreset = useUiStore((s) => s.accentPreset);

  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const setCompactDensity = useUiStore((s) => s.setCompactDensity);
  const setReducedMotion = useUiStore((s) => s.setReducedMotion);
  const setShowSampleBadges = useUiStore((s) => s.setShowSampleBadges);
  const setAccentPreset = useUiStore((s) => s.setAccentPreset);
  const resetPreferences = useUiStore((s) => s.resetPreferences);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Profile placeholder, theme and layout preferences, and live API diagnostics."
        badge="Client Preferences"
        badgeVariant="neutral"
        actions={
          <Button type="button" variant="outline" size="sm" onClick={resetPreferences}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Defaults
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Authenticated Operator Profile */}
        <DashboardCard
          title="Authenticated Profile"
          description="Managed via Firebase Authentication and synced to MongoDB Atlas."
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          headerAction={
            <Button type="button" variant="outline" size="sm" onClick={() => void logout()}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="profile-name"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Display Name
                </label>
                <Input
                  id="profile-name"
                  value={user?.displayName || "Not set"}
                  disabled
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="profile-email"
                  className="text-xs font-medium text-foreground-secondary"
                >
                  Account Email
                </label>
                <Input id="profile-email" value={user?.email || "Not available"} disabled />
              </div>
            </div>
            <p className="font-mono text-[11px] text-foreground-muted">
              UID: {user?.uid ?? "Not signed in"}
            </p>
          </div>
        </DashboardCard>

        {/* Theme Preferences */}
        <DashboardCard
          title="Theme & Visual Preferences"
          description="Customize the dark cybersecurity console appearance."
          icon={<Palette className="h-4 w-4" aria-hidden="true" />}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Base Theme</p>
                <p className="text-xs text-foreground-secondary">
                  Dark Cybersecurity Console (Default)
                </p>
              </div>
              <Badge variant="default">Dark Active</Badge>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Primary Accent Tone</p>
                <p className="text-xs text-foreground-secondary">
                  Switches primary highlight tokens across the console.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={accentPreset === "cyan" ? "default" : "outline"}
                  onClick={() => setAccentPreset("cyan")}
                >
                  Electric Cyan
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={accentPreset === "blue" ? "default" : "outline"}
                  onClick={() => setAccentPreset("blue")}
                >
                  Sky Blue
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Reduced Motion</p>
                <p className="text-xs text-foreground-secondary">
                  Disables page transition animations.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={reducedMotion ? "default" : "secondary"}
                onClick={() => setReducedMotion(!reducedMotion)}
              >
                {reducedMotion ? "Enabled" : "Disabled"}
              </Button>
            </div>
          </div>
        </DashboardCard>

        {/* Application Preferences */}
        <DashboardCard
          title="Application Preferences"
          description="Saved locally in your browser for the console layout."
          icon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Sidebar Layout</p>
                <p className="text-xs text-foreground-secondary">
                  Current desktop state: {sidebarCollapsed ? "Collapsed" : "Expanded"}
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={toggleSidebarCollapsed}>
                Toggle Sidebar
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Compact Spacing</p>
                <p className="text-xs text-foreground-secondary">
                  Reduces vertical padding in the main workspace.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={compactDensity ? "default" : "secondary"}
                onClick={() => setCompactDensity(!compactDensity)}
              >
                {compactDensity ? "Compact" : "Comfortable"}
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Sample Dataset Notices</p>
                <p className="text-xs text-foreground-secondary">
                  Display banners distinguishing mock UI metrics from live APIs.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={showSampleBadges ? "default" : "secondary"}
                onClick={() => setShowSampleBadges(!showSampleBadges)}
              >
                {showSampleBadges ? "Visible" : "Hidden"}
              </Button>
            </div>
          </div>
        </DashboardCard>

        {/* Live API Diagnostics (Preserved from Phase 1) */}
        <DashboardCard
          title="API Connectivity Diagnostics"
          description="Live verification of frontend-to-backend communication."
          icon={<Server className="h-4 w-4" aria-hidden="true" />}
          headerAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void healthQuery.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Test Connection
            </Button>
          }
        >
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <dt className="text-foreground-secondary">Health Endpoint</dt>
              <dd className="font-mono text-xs text-cyber-cyan">
                {getResolvedApiEndpoint("/health")}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <dt className="text-foreground-secondary">Status</dt>
              <dd>
                {healthQuery.isLoading ? (
                  <Badge variant="warning">Checking</Badge>
                ) : healthQuery.isError ? (
                  <Badge variant="danger">Unreachable</Badge>
                ) : (
                  <Badge variant="success">Healthy</Badge>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-foreground-secondary">API Message</dt>
              <dd className="font-mono text-xs text-foreground">
                {healthQuery.data?.message ?? "No response"}
              </dd>
            </div>
          </dl>
        </DashboardCard>
      </div>
    </div>
  );
}
