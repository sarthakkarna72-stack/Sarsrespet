import { cn } from "../../lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export interface MetricCardProps {
  label: string;
  value: string | number;
  trend?: {
    direction: "up" | "down" | "flat";
    percentage: string | number;
  };
  className?: string;
}

/**
 * MetricCard — Single KPI with optional trend indicator.
 *
 * ## When to use
 * - Dashboard KPIs
 * - Single metric with trend
 *
 * ## When NOT to use
 * - Multi-value comparisons
 * - Lists of records
 */
export function MetricCard({ label, value, trend, className }: MetricCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface p-5",
        className,
      )}
    >
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-text-primary">{value}</p>
      {trend && (
        <div className="mt-2 flex items-center gap-1 text-xs font-medium">
          {trend.direction === "up" && (
            <TrendingUp className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          )}
          {trend.direction === "down" && (
            <TrendingDown className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
          )}
          {trend.direction === "flat" && (
            <Minus className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
          )}
          <span
            className={
              trend.direction === "up"
                ? "text-success"
                : trend.direction === "down"
                  ? "text-danger"
                  : "text-text-muted"
            }
          >
            {trend.percentage}%
          </span>
        </div>
      )}
    </div>
  );
}
