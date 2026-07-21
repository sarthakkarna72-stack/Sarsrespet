import { cn } from "../../lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circle" | "rect";
}

/**
 * Skeleton — Loading placeholder for content.
 *
 * ## When to use
 * - Initial page load
 * - Async data loading
 *
 * ## When NOT to use
 * - Empty states (use EmptyState)
 * - Error states
 */
export function Skeleton({
  className,
  variant = "text",
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-surface-hover",
        variant === "text" && "h-4 w-full",
        variant === "circle" && "h-10 w-10 rounded-full",
        variant === "rect" && "h-24 w-full",
        className,
      )}
      aria-hidden="true"
      {...props}
    />
  );
}
