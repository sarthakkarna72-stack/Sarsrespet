import { cn } from '../../lib/utils';

interface TopNavProps {
  className?: string;
}

export function TopNav({ className }: TopNavProps) {
  return (
    <header className={cn('flex h-14 items-center px-6', className)}>
      <div className="flex-1" />
      {/* User menu placeholder */}
    </header>
  );
}
