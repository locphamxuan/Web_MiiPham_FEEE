'use client';

import { Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/format';

/** Numeric stepper. Commits on blur/enter; step buttons move by `step` but never below `min`. */
export function QuantityInput({ value, onChange, min = 1, step = 1, id, invalid, className, label }: Readonly<{ value: number; onChange: (v: number) => void; min?: number; step?: number; id?: string; invalid?: boolean; className?: string; label?: string }>) {
  const t = useTranslations('product');
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const commit = (raw: string) => {
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 1) {
      setText(String(value));
      return;
    }
    onChange(Math.min(n, 1_000_000));
  };
  const btn = 'grid size-10 place-items-center text-ink hover:bg-brand-50 disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400';
  return (
    <div className={cn('inline-flex items-center overflow-hidden rounded-full border bg-white focus-within:ring-2 focus-within:ring-brand-200', invalid ? 'border-red-400' : 'border-line', className)}>
      <button type="button" className={btn} aria-label={t('decrease')} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        aria-label={label ?? t('quantity')}
        aria-invalid={invalid || undefined}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit((e.target as HTMLInputElement).value))}
        className="h-10 w-16 border-x border-line bg-transparent text-center text-sm font-medium tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={btn} aria-label={t('increase')} onClick={() => onChange(value + step)}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
