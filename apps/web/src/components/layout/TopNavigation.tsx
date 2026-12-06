import { Activity, LogOut, Menu, ScanSearch, Shield, User } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_NAV_ITEMS } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useApiHealth } from "@/hooks/use-api-health";
import { useUiStore } from "@/stores/ui-store";

export function TopNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const { data: health, isLoading, isError } = useApiHealth();
  const { user, logout } = useAuth();

  const currentNav = APP_NAV_ITEMS.find((item) => item.path === location.pathname);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link
            to="/dashboard"
            className="hidden items-center gap-1.5 text-foreground-muted hover:text-foreground sm:inline-flex"
          >
            <Shield className="h-3.5 w-3.5 text-cyber-cyan" aria-hidden="true" />
            <span>Console</span>
          </Link>
          <span className="hidden text-foreground-muted sm:inline">/</span>
          <span className="truncate font-medium text-foreground">
            {currentNav?.label ?? "Workspace"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
          <Link to="/scanner/message">
            <ScanSearch className="h-3.5 w-3.5 text-cyber-cyan" aria-hidden="true" />
            Quick Scan
          </Link>
        </Button>

        {isLoading ? (
          <Badge variant="warning" className="font-mono">
            <Activity className="h-3 w-3 animate-pulse" aria-hidden="true" />
            <span className="hidden sm:inline">API Checking</span>
            <span className="sm:hidden">API</span>
          </Badge>
        ) : isError || !health?.success ? (
          <Badge variant="danger" className="font-mono">
            <Activity className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">API Offline</span>
            <span className="sm:hidden">Offline</span>
          </Badge>
        ) : (
          <Badge variant="success" className="font-mono">
            <Activity className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">API Online</span>
            <span className="sm:hidden">Online</span>
          </Badge>
        )}

        {user ? (
          <div className="flex items-center gap-2">
            <Badge variant="neutral" className="hidden max-w-[180px] truncate sm:inline-flex">
              <User className="h-3 w-3 text-cyber-cyan" aria-hidden="true" />
              <span className="truncate">{user.displayName || user.email}</span>
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleLogout()}
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        ) : (
          <Button asChild variant="outline" size="sm">
            <Link to="/login">Sign In</Link>
          </Button>
        )}
      </div>
    </header>
  );
}
