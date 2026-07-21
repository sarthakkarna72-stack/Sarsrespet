import { cn } from "../../lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const cardVariants = cva("rounded-lg border bg-surface", {
  variants: {
    variant: {
      default: "border-border",
      elevated: "border-border shadow-sm",
      bordered: "border-border-strong",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

/**
 * Card — Container for grouping related summary info.
 *
 * ## When to use
 * - Dashboard widgets
 * - Grouping related summary info
 * - Settings sections
 *
 * ## When NOT to use
 * - Displaying lists of data rows (use Table)
 */
export function Card({ className, variant, children, ...props }: CardProps) {
  return (
    <div className={cn(cardVariants({ variant, className }))} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-6 pt-6 pb-0", className)} {...props} />;
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center px-6 pb-6 pt-0",
        className,
      )}
      {...props}
    />
  );
}

export { cardVariants };
