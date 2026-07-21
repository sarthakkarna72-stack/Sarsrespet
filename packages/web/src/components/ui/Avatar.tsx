import * as RadixAvatar from '@radix-ui/react-avatar';
import { cn } from '../../lib/utils';

interface AvatarProps {
  src?: string;
  alt?: string;
  fallback: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Avatar({ src, alt, fallback, size = 'md', className }: AvatarProps) {
  return (
    <RadixAvatar.Root className={cn(className)}>
      <RadixAvatar.Image src={src} alt={alt} />
      <RadixAvatar.Fallback>{fallback}</RadixAvatar.Fallback>
    </RadixAvatar.Root>
  );
}
