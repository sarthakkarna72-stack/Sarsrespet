import { cn } from '../../lib/utils';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  label?: string;
}

export function TextArea({ error, label, className, id, ...props }: TextAreaProps) {
  return (
    <div className={cn(className)}>
      {label && <label htmlFor={id}>{label}</label>}
      <textarea id={id} {...props} />
      {error && <p>{error}</p>}
    </div>
  );
}
