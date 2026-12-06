import type * as React from "react";
import { APP_NAME, APP_TAGLINE } from "@scamshield/shared";
import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export function AuthCardShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-foreground cyber-grid-bg">
      <div className="mb-6 text-center">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyber-cyan/40 bg-cyber-cyan/10 text-cyber-cyan">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="text-left">
            <p className="text-base font-semibold tracking-tight">{APP_NAME}</p>
            <p className="font-mono text-[11px] text-cyber-cyan">{APP_TAGLINE}</p>
          </div>
        </Link>
      </div>

      <div className="glass-panel w-full max-w-md rounded-xl p-6 shadow-glass sm:p-8">
        <div className="mb-6 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="text-xs text-foreground-secondary">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
