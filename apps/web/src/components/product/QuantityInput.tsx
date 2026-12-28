'use client';

import { Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

/** Numeric stepper from 1 up. Commits on blur/enter. */
export function QuantityInput({ value, onChange, id, label }: Readonly<{ value: number; onChange: (v: number) => void; id?: string; label?: string }>) {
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
    <div className="inline-flex items-center overflow-hidden rounded-full border border-line bg-white focus-within:ring-2 focus-within:ring-brand-200">
      <button type="button" className={btn} aria-label={t('decrease')} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        aria-label={label ?? t('quantity')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit((e.target as HTMLInputElement).value))}
        className="h-10 w-16 border-x border-line bg-transparent text-center text-sm font-medium tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={btn} aria-label={t('increase')} onClick={() => onChange(value + 1)}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
