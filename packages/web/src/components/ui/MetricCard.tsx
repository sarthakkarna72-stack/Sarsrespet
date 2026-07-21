import { cn } from '../../lib/utils';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: { value: number; label: string };
  icon?: React.ReactNode;
  className?: string;
}

export function MetricCard({ title, value, subtitle, trend, icon, className }: MetricCardProps) {
  return (
    <div className={cn(className)}>
      {icon && <div>{icon}</div>}
      <p>{title}</p>
      <p>{value}</p>
      {subtitle && <p>{subtitle}</p>}
      {trend && <p>{trend.value}% {trend.label}</p>}
    </div>
  );
}
