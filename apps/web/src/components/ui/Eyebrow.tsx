import { cn } from '@/lib/format';

/** Small uppercase kicker above a heading, with a champagne rule. `onDark` for brand panels/banners. */
export function Eyebrow({ children, onDark, className }: Readonly<{ children: React.ReactNode; onDark?: boolean; className?: string }>) {
  return (
    <p className={cn('inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]', onDark ? 'text-gold-100' : 'text-gold-600', className)}>
      <span className="h-px w-6 origin-left animate-grow-x bg-gold-400" aria-hidden />
      {children}
    </p>
  );
}
