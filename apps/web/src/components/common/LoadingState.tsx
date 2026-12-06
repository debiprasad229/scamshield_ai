import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LoadingStateProps {
  label?: string;
  detail?: string;
  className?: string;
}

export function LoadingState({
  label = "Establishing telemetry...",
  detail,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-border bg-surface/70 px-6 py-10 text-center",
        className,
      )}
    >
      <Loader2 className="h-7 w-7 animate-spin text-cyber-cyan" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-foreground">{label}</p>
      {detail ? <p className="mt-1 max-w-md text-xs text-foreground-secondary">{detail}</p> : null}
    </div>
  );
}
