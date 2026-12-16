import { useTranslations } from 'next-intl';
import type { StockStatus } from '@b2b/shared';
import { Badge, type BadgeTone } from '@/components/ui/Badge';

const TONE: Record<StockStatus, BadgeTone> = { IN_STOCK: 'green', LOW_STOCK: 'amber', OUT_OF_STOCK: 'gray', PRE_ORDER: 'blue' };

/** Public stock status only – exact quantities are never shown (BR-05). */
export function StockBadge({ status, className }: { status: StockStatus; className?: string }) {
  const t = useTranslations('stock');
  return (
    <Badge tone={TONE[status]} className={className}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {t(status)}
    </Badge>
  );
}
