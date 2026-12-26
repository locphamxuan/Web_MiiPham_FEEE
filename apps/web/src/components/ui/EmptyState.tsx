import { cn } from '@/lib/format';

export function EmptyState({ icon, title, description, action, className }: Readonly<{ icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode; className?: string }>) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-white px-6 py-14 text-center', className)}>
      {icon && <div className="mb-4 grid size-16 animate-float place-items-center rounded-full bg-brand-50 text-brand-400 ring-8 ring-brand-50/50 [&_svg]:size-7 [&_svg]:stroke-[1.5]" aria-hidden>{icon}</div>}
      <h2 className="text-balance text-lg font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
