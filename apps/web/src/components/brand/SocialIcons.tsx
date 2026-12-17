/** Brand glyphs drawn inline (lucide no longer ships brand logos). Decorative: the parent link carries the label. */
export function ZaloIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="12" fill="#0068ff" />
      <path fill="#fff" d="M24 10c-8.8 0-16 6-16 13.4 0 4.2 2.3 8 6 10.4l-1.2 4.8c-.1.5.4.9.9.6l5.6-3.1c1.5.4 3.1.6 4.7.6 8.8 0 16-6 16-13.3S32.8 10 24 10Z" />
      <text x="24" y="27.2" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="8.6" fontWeight="700" fill="#0068ff">Zalo</text>
    </svg>
  );
}

export function FacebookIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="12" fill="#1877f2" />
      <path fill="#fff" d="M26.6 39V26.4h4.2l.7-5h-4.9v-3.2c0-1.4.4-2.4 2.5-2.4h2.6v-4.4c-.5-.1-2-.2-3.8-.2-3.7 0-6.3 2.3-6.3 6.5v3.7h-4.2v5h4.2V39h5Z" />
    </svg>
  );
}
