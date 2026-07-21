import { cn } from "../lib/utils";

export interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * PageContainer — Consistent page wrapper with max-width constraint.
 */
export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div className={cn("flex-1 overflow-auto", className)}>
      <div className="max-w-7xl mx-auto px-6 py-6">{children}</div>
    </div>
  );
}
