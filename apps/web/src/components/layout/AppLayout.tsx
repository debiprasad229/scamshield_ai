import { motion } from "framer-motion";
import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNavigation } from "@/components/layout/TopNavigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

export function AppLayout() {
  const location = useLocation();
  const compactDensity = useUiStore((s) => s.compactDensity);
  const reducedMotion = useUiStore((s) => s.reducedMotion);
  const accentPreset = useUiStore((s) => s.accentPreset);

  useEffect(() => {
    const root = document.documentElement;
    if (accentPreset === "blue") {
      root.style.setProperty("--accent-cyan", "#38bdf8");
      root.style.setProperty("--border-accent", "rgba(56, 189, 248, 0.4)");
    } else {
      root.style.setProperty("--accent-cyan", "#00e5ff");
      root.style.setProperty("--border-accent", "rgba(0, 229, 255, 0.35)");
    }
  }, [accentPreset]);

  return (
    <div className="flex min-h-screen bg-canvas text-foreground cyber-grid-bg">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavigation />
        <main
          className={cn(
            "flex-1 px-4 sm:px-6 lg:px-8",
            compactDensity ? "py-4" : "py-6",
          )}
        >
          <motion.div
            key={location.pathname}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
            className="mx-auto max-w-7xl"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
