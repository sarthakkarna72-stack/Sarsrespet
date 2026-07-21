import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

export function Input({ error, label, className, id, ...props }: InputProps) {
  return (
    <div className={cn(className)}>
      {label && <label htmlFor={id}>{label}</label>}
      <input id={id} {...props} />
      {error && <p>{error}</p>}
    </div>
  );
}
