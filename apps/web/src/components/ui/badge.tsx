import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "border-cyber-cyan/30 bg-cyber-cyan/10 text-cyber-cyan",
        secondary: "border-cyber-blue/30 bg-cyber-blue/10 text-cyber-blue",
        success: "border-cyber-emerald/30 bg-cyber-emerald/10 text-cyber-emerald",
        warning: "border-cyber-amber/30 bg-cyber-amber/10 text-cyber-amber",
        danger: "border-cyber-red/30 bg-cyber-red/10 text-cyber-red",
        neutral: "border-border bg-surface-elevated text-foreground-secondary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
