import { BarChart3 } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/common/EmptyState";

export interface TelemetryPoint {
  label: string;
  count: number;
}

export interface TelemetryChartProps {
  data: readonly TelemetryPoint[];
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Reusable Recharts telemetry chart.
 * Renders an explicit EmptyState when no real telemetry points exist (e.g. Phase 1).
 */
export function TelemetryChart({
  data,
  emptyTitle = "No Telemetry Data Yet",
  emptyDescription = "Threat trend visualizations will activate once real scan records are persisted in MongoDB Atlas (Phase 4).",
}: TelemetryChartProps) {
  if (data.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={[...data]} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
          <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0a101f",
              borderColor: "rgba(0, 229, 255, 0.35)",
              borderRadius: "8px",
              color: "#f1f5f9",
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#00e5ff"
            fill="rgba(0, 229, 255, 0.15)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
