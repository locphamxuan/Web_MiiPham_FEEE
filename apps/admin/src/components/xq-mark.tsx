import { cn } from '@/lib/format';

/**
 * Công ty XQ monogram: an "X" of two strokes beside a "Q" ring with a tail, on a rounded square.
 * Pure SVG (no font dependency); colours follow `currentColor` for the tile and white for the letters.
 */
export function XqMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('shrink-0', className)} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <rect width="40" height="40" rx="10" fill="currentColor" />
      <g fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
        <path d="M8.5 12.5 18 27.5M18 12.5 8.5 27.5" />
        <circle cx="26.75" cy="20" r="6.25" />
        <path d="m29.4 22.9 3.6 4.6" />
      </g>
    </svg>
  );
}
