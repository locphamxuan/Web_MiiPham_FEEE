import { Inbox, Loader2 } from 'lucide-react';
import { cn } from '@/lib/format';

export function EmptyState({ title = 'Chưa có dữ liệu', description, action, icon, className }: Readonly<{ title?: string; description?: React.ReactNode; action?: React.ReactNode; icon?: React.ReactNode; className?: string }>) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <div className="mb-3 text-stone-400 [&_svg]:h-7 [&_svg]:w-7 [&_svg]:stroke-[1.5]" aria-hidden>{icon ?? <Inbox />}</div>
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: Readonly<{ className?: string }>) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-brand-500', className)} aria-label="Đang tải" />;
}

export function LoadingBlock({ className }: Readonly<{ className?: string }>) {
  return (
    <div className={cn('grid place-items-center py-16', className)}>
      <Spinner />
    </div>
  );
}

export function Skeleton({ className }: Readonly<{ className?: string }>) {
  return <div className={cn('animate-pulse rounded-md bg-stone-100', className)} />;
}

export function Alert({ tone = 'info', title, children, className }: Readonly<{ tone?: 'info' | 'warning' | 'error' | 'success'; title?: React.ReactNode; children?: React.ReactNode; className?: string }>) {
  const tones = {
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-red-200 bg-red-50 text-red-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  };
  const classes = cn('block rounded-lg border px-4 py-3 text-sm', tones[tone], className);
  const body = (
    <>
      {title && <p className="font-medium">{title}</p>}
      {children && <div className={cn(title ? 'mt-0.5' : undefined, 'text-[13px] opacity-90')}>{children}</div>}
    </>
  );
  if (tone === 'error') {
    return (
      <div role="alert" className={classes}>
        {body}
      </div>
    );
  }
  return <output className={classes}>{body}</output>;
}
