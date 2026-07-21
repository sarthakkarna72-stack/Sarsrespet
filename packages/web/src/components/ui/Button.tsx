import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";
import { Loader2 } from "lucide-react";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-text-inverse hover:bg-primary-hover",
        secondary:
          "bg-surface border border-border text-text-primary hover:bg-surface-hover",
        ghost:
          "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
        destructive: "bg-danger text-text-inverse hover:bg-red-600",
      },
      size: {
        sm: "h-8 px-3 text-sm",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

/**
 * Button — Primary action trigger.
 *
 * ## When to use
 * - Initiating an action (create, save, send, delete)
 * - Form submissions
 * - Primary page actions (page header CTA)
 *
 * ## When NOT to use
 * - Navigation between pages (use links)
 * - Inline text actions (use Link component)
 * - Toggles (use Switch or Checkbox)
 *
 * ## Accessibility
 * - Renders <button> element (keyboard-focusable by default)
 * - Loading state announces "Loading" to screen readers
 * - Destructive variant requires confirmation pattern
 * - Icon-only buttons require aria-label
 *
 * ## Responsive
 * - Full-width on mobile (<640px) for primary actions in forms
 * - Default size reduces to sm on small viewports where appropriate
 *
 * ## Variants
 * - primary: Main action, one per section
 * - secondary: Supporting action
 * - ghost: Low-priority, toolbar actions
 * - destructive: Delete, remove, irreversible
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading ? true : undefined}
        {...props}
      >
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
