import { cn } from '@/lib/format';

export function Card({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return <div className={cn('rounded-card border border-line bg-white shadow-[0_1px_2px_rgba(127,26,58,0.04)]', className)} {...props} />;
}

export function CardHeader({ title, description, actions, className }: Readonly<{ title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; className?: string }>) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5', className)}>
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return <div className={cn('p-5', className)} {...props} />;
}

/** Label/value list for detail pages. */
export function DescriptionList({ items, className }: Readonly<{ items: [string, React.ReactNode][]; className?: string }>) {
  return (
    <dl className={cn('grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-2 text-sm', className)}>
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 break-words">{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
