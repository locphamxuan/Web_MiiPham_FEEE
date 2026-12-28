/**
 * XQ Beauty & Health monogram: an "X" of two strokes beside a "Q" ring with a tail, on a rounded square.
 * Pure SVG (no font dependency). The tile follows `currentColor`; the letters are white.
 * Decorative by default: next to the brand name it must stay silent for screen readers.
 */
export function XqMark({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 40 40" className={className ? `shrink-0 ${className}` : 'shrink-0'} aria-hidden focusable="false">
      <rect width="40" height="40" rx="10" fill="currentColor" />
      <g fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
        <path d="M8.5 12.5 18 27.5M18 12.5 8.5 27.5" />
        <circle cx="26.75" cy="20" r="6.25" />
        <path d="m29.4 22.9 3.6 4.6" />
      </g>
    </svg>
  );
}
