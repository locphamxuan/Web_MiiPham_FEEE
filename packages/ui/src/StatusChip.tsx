export type ChipTone = 'brand' | 'green' | 'amber' | 'red' | 'gray' | 'blue' | 'violet' | 'orange';

/** Quiet status chip: tinted background, hairline border and a coloured dot carrying the meaning. */
const TONES: Record<ChipTone, { chip: string; dot: string }> = {
  brand: { chip: 'border-brand-200 bg-brand-50 text-brand-800', dot: 'bg-brand-600' },
  green: { chip: 'border-emerald-200 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  amber: { chip: 'border-amber-200 bg-amber-50 text-amber-900', dot: 'bg-amber-500' },
  red: { chip: 'border-red-200 bg-red-50 text-red-800', dot: 'bg-red-500' },
  gray: { chip: 'border-stone-200 bg-stone-50 text-stone-700', dot: 'bg-stone-400' },
  blue: { chip: 'border-sky-200 bg-sky-50 text-sky-800', dot: 'bg-sky-500' },
  violet: { chip: 'border-violet-200 bg-violet-50 text-violet-800', dot: 'bg-violet-500' },
  orange: { chip: 'border-orange-200 bg-orange-50 text-orange-800', dot: 'bg-orange-500' },
};

type StatusChipProps = Readonly<{
  tone: ChipTone;
  dot?: boolean;
  /** Extra classes, e.g. the text size used by each app. */
  className?: string;
  children: React.ReactNode;
}>;

export function StatusChip({ tone, dot = true, className, children }: StatusChipProps) {
  const base = `inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 font-medium ${TONES[tone].chip}`;
  return (
    <span className={className ? `${base} ${className}` : base}>
      {dot && <span className={`size-1.5 shrink-0 rounded-full ${TONES[tone].dot}`} aria-hidden />}
      {children}
    </span>
  );
}
