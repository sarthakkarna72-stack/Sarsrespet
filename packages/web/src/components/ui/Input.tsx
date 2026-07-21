import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

/**
 * Input — Text input field.
 *
 * ## When to use
 * - Form fields (email, text, number, etc.)
 * - Search inputs
 *
 * ## When NOT to use
 * - Multi-line text (use Textarea)
 * - Toggle choices (use Select, Checkbox, or Switch)
 */
const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type, disabled, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-text-primary placeholder:text-text-muted",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-0",
          error && "border-danger",
          disabled && "opacity-50 cursor-not-allowed",
          className,
        )}
        ref={ref}
        disabled={disabled}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
