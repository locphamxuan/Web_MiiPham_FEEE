'use client';
import { toDateInput } from '@/lib/format';
import { Input } from './ui';

export interface Range {
  from: string;
  to: string;
}

export const lastDays = (days: number): Range => ({ from: toDateInput(new Date(Date.now() - (days - 1) * 86_400_000)), to: toDateInput(new Date()) });

const PRESETS = [
  { label: '7 ngày', days: 7 },
  { label: '30 ngày', days: 30 },
  { label: '90 ngày', days: 90 },
];

export function DateRangeFilter({ value, onChange, presets = true }: Readonly<{ value: Range; onChange: (r: Range) => void; presets?: boolean }>) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets &&
        PRESETS.map((p) => {
          const r = lastDays(p.days);
          const active = r.from === value.from && r.to === value.to;
          return (
            <button
              key={p.days}
              type="button"
              onClick={() => onChange(r)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${active ? 'bg-brand-600 text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'}`}
            >
              {p.label}
            </button>
          );
        })}
      <Input type="date" aria-label="Từ ngày" className="h-8 w-36 text-xs" value={value.from} max={value.to || undefined} onChange={(e) => onChange({ ...value, from: e.target.value })} />
      <span className="text-xs text-muted">→</span>
      <Input type="date" aria-label="Đến ngày" className="h-8 w-36 text-xs" value={value.to} min={value.from || undefined} onChange={(e) => onChange({ ...value, to: e.target.value })} />
    </div>
  );
}
