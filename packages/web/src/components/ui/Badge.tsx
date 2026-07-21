import { cn } from "../../lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-surface-hover text-text-secondary",
        success: "bg-success-subtle text-success",
        warning: "bg-warning-subtle text-warning",
        danger: "bg-danger-subtle text-danger",
        info: "bg-primary-subtle text-info",
        primary: "bg-primary text-text-inverse",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
  dotColor?: string;
}

/**
 * Badge — Status label or indicator.
 *
 * ## When to use
 * - Status labels (Lead status, Job status, Invoice status)
 * - Small inline indicators
 *
 * ## When NOT to use
 * - Categorization tags (use Tag component — future)
 * - Interactive selections (use Chip — future)
 */
export function Badge({
  className,
  variant,
  dot,
  dotColor,
  children,
  ...props
}: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props}>
      {dot && (
        <span
          className={cn(
            "mr-1.5 h-2 w-2 rounded-full",
            dotColor ?? "bg-current",
          )}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

export { badgeVariants };
