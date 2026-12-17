import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/format';

export function Spinner({ className, label }: Readonly<{ className?: string; label?: string }>) {
  return (
    <output className={cn('flex items-center justify-center gap-2 py-10 text-sm text-muted', className)}>
      <Loader2 className="size-5 animate-spin text-brand-500" aria-hidden />
      {label && <span>{label}</span>}
    </output>
  );
}

export function Skeleton({ className }: Readonly<{ className?: string }>) {
  return <div className={cn('animate-pulse rounded-xl bg-brand-100/60', className)} aria-hidden />;
}
