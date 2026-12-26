'use client';
import { cn } from '@/lib/format';

export function Tabs<T extends string>({ value, onChange, items, className }: Readonly<{ value: T; onChange: (v: T) => void; items: { value: T; label: React.ReactNode; count?: number }[]; className?: string }>) {
  return (
    <div role="tablist" className={cn('flex gap-1 overflow-x-auto', className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-[background-color,color,scale] duration-200 active:scale-95',
            value === it.value ? 'bg-brand-600 text-white' : 'text-muted hover:bg-brand-50 hover:text-ink',
          )}
        >
          {it.label}
          {it.count != null && <span className={cn('rounded-full px-1.5 text-[10px]', value === it.value ? 'bg-white/20' : 'bg-brand-50 text-brand-700')}>{it.count}</span>}
        </button>
      ))}
    </div>
  );
}
