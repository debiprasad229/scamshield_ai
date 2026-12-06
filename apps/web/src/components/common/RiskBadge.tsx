import type { RiskLevel } from "@scamshield/shared";
import { Badge, type BadgeProps } from "@/components/ui/badge";

const RISK_DISPLAY: Record<
  RiskLevel,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  safe: { label: "Safe", variant: "success" },
  low: { label: "Low Risk", variant: "secondary" },
  medium: { label: "Medium Risk", variant: "warning" },
  high: { label: "High Risk", variant: "warning" },
  critical: { label: "Critical", variant: "danger" },
};

export function RiskBadge({
  level,
  className,
}: {
  level: RiskLevel;
  className?: string;
}) {
  const config = RISK_DISPLAY[level];
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
