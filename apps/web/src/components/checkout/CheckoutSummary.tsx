import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { PricedCart, PricedLine } from '@/lib/types';
import type { CartLine } from '@/providers/CartProvider';
import { formatVnd } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';

/** Lines and totals next to the checkout form; `onLineNote` adds a note field per line (wholesale request). */
export function CheckoutSummary({ lines, priced, onLineNote, children }: Readonly<{ lines: CartLine[]; priced: PricedCart | null; onLineNote?: (variantId: string, note: string) => void; children: React.ReactNode }>) {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const tcart = useTranslations('cart');
  const byId = new Map(priced?.items.map((i) => [i.variantId, i]));

  const linePrice = (p: PricedLine | undefined) => {
    if (!p) return '…';
    return p.lineTotal == null ? tc('contactPrice') : formatVnd(p.lineTotal);
  };

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold">{t('yourOrder')}</h2>
        <Link href="/gio-hang" className="text-sm font-medium text-brand-700 hover:underline">
          {t('editCart')}
        </Link>
      </div>
      <ul className="divide-y divide-line">
        {lines.map((l) => {
          const p = byId.get(l.variantId);
          return (
            <li key={l.variantId} className="py-3">
              <div className="flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium leading-snug text-ink">{p?.productName ?? l.productName ?? '…'}</p>
                  <p className="text-xs text-muted">
                    {p?.variantName ?? l.variantName} × {l.qty}
                  </p>
                  {p && p.problems.length > 0 && <p className="mt-1 text-xs text-red-600">{p.problems.map((x) => tcart(`problem_${x}`)).join(' · ')}</p>}
                </div>
                <p className="shrink-0 font-medium tabular-nums">{linePrice(p)}</p>
              </div>
              {onLineNote && (
                <Input
                  label={<span className="text-xs font-normal text-muted">{t('lineNote')}</span>}
                  value={l.note ?? ''}
                  onChange={(e) => onLineNote(l.variantId, e.target.value)}
                  maxLength={500}
                  className="mt-2"
                />
              )}
            </li>
          );
        })}
      </ul>
      <dl className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">{tcart('subtotal')}</dt>
          <dd className="font-semibold tabular-nums">{priced ? formatVnd(priced.subtotal) : '—'}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">{tcart('shipping')}</dt>
          <dd className="text-muted">{tcart('shippingNote')}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted">{t('shippingConfirm')}</p>
      {children}
    </Card>
  );
}
