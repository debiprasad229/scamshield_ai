import { APP_NAME, APP_TAGLINE } from "@scamshield/shared";
import { ChevronLeft, ChevronRight, ShieldCheck, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { APP_NAV_ITEMS, NAV_GROUPS } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

function SidebarContent({ collapsed }: { collapsed: boolean }) {
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-16 items-center border-b border-border px-4",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <Link
          to="/"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyber-cyan/40 bg-cyber-cyan/10 text-cyber-cyan">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                {APP_NAME}
              </p>
              <p className="truncate text-[11px] font-mono text-cyber-cyan/80">
                {APP_TAGLINE}
              </p>
            </div>
          ) : null}
        </Link>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => {
          const items = APP_NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group} className="space-y-1">
              {!collapsed ? (
                <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
                  {group}
                </p>
              ) : null}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={() => setMobileNavOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                            collapsed ? "justify-center" : "",
                            isActive
                              ? "border border-border-accent bg-cyber-cyan/10 text-cyber-cyan"
                              : "border border-transparent text-foreground-secondary hover:bg-surface-elevated hover:text-foreground",
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        {!collapsed ? (
          <div className="rounded-md border border-border bg-surface-elevated/70 px-3 py-2.5">
            <p className="font-mono text-[11px] text-cyber-cyan">SCAMSHIELD AI</p>
            <p className="mt-0.5 text-xs text-foreground-secondary">
              Firebase Auth & Atlas Live
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
            <span
              title="ScamShield AI"
              className="h-2.5 w-2.5 rounded-full bg-cyber-cyan"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar() {
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "relative hidden shrink-0 border-r border-border bg-surface/95 transition-[width] duration-200 lg:flex lg:flex-col",
          sidebarCollapsed ? "w-[72px]" : "w-64",
        )}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleSidebarCollapsed}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3.5 top-20 z-20 h-7 w-7 rounded-full border-border bg-surface-elevated text-foreground-secondary hover:text-cyber-cyan"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </Button>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3.5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
            <SidebarContent collapsed={false} />
          </aside>
        </div>
      ) : null}
    </>
  );
}
