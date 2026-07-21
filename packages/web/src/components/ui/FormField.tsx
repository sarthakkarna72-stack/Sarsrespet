import { Input } from "./Input";
import { cn } from "../../lib/utils";
import type { InputHTMLAttributes } from "react";

export interface FormFieldProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/**
 * FormField — Label + Input + Error message combination.
 */
export function FormField({
  label,
  error,
  id,
  className,
  ...props
}: FormFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-text-secondary"
      >
        {label}
      </label>
      <Input id={id} error={!!error} {...props} />
      {error && (
        <p className="mt-1 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
