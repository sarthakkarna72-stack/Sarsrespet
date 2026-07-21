import { cn } from '../../lib/utils';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  label?: string;
  options: { value: string; label: string }[];
}

export function Select({ error, label, options, className, id, ...props }: SelectProps) {
  return (
    <div className={cn(className)}>
      {label && <label htmlFor={id}>{label}</label>}
      <select id={id} {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p>{error}</p>}
    </div>
  );
}
