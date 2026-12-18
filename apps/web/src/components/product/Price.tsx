import { useTranslations } from 'next-intl';
import { formatVnd, cn } from '@/lib/format';

/** VND price; `null` means "contact for price" (price on request). */
export function Price({ value, prefix, unit, className, size = 'md' }: Readonly<{ value: number | null | undefined; prefix?: string; unit?: string; className?: string; size?: 'sm' | 'md' | 'lg' }>) {
  const t = useTranslations('common');
  const sizes = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl sm:text-3xl' };
  if (value == null) return <span className={cn('font-semibold text-brand-700', sizes[size], className)}>{t('contactPrice')}</span>;
  return (
    <span className={cn('font-bold tabular-nums text-brand-700', sizes[size], className)}>
      {prefix && <span className="mr-1 text-xs font-normal text-muted">{prefix}</span>}
      {formatVnd(value)}
      {unit && <span className="ml-0.5 text-xs font-normal text-muted">/{unit}</span>}
    </span>
  );
}
