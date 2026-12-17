import { cn } from '@/lib/format';

type Tone = 'brand' | 'green' | 'amber' | 'red' | 'gray' | 'blue' | 'violet';

/** Quiet status chip: tinted background, hairline border and a coloured dot carrying the meaning. */
const tones: Record<Tone, { chip: string; dot: string }> = {
  brand: { chip: 'border-brand-200 bg-brand-50 text-brand-800', dot: 'bg-brand-600' },
  green: { chip: 'border-emerald-200 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  amber: { chip: 'border-amber-200 bg-amber-50 text-amber-900', dot: 'bg-amber-500' },
  red: { chip: 'border-red-200 bg-red-50 text-red-800', dot: 'bg-red-500' },
  gray: { chip: 'border-stone-200 bg-stone-50 text-stone-700', dot: 'bg-stone-400' },
  blue: { chip: 'border-sky-200 bg-sky-50 text-sky-800', dot: 'bg-sky-500' },
  violet: { chip: 'border-violet-200 bg-violet-50 text-violet-800', dot: 'bg-violet-500' },
};

export function Badge({ tone = 'brand', dot = true, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium', tones[tone].chip, className)}>
      {dot && <span className={cn('size-1.5 shrink-0 rounded-full', tones[tone].dot)} aria-hidden />}
      {children}
    </span>
  );
}

export type { Tone as BadgeTone };
