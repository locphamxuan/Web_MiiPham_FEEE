'use client';

import Link from 'next/link';
import { AlertCircle, ImageOff, ShoppingBag, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCart } from '@/providers/CartProvider';
import { usePricedCart } from '@/lib/use-priced-cart';
import type { PricedLine } from '@/lib/types';
import { formatVnd, cn } from '@/lib/format';
import { QuantityInput } from '@/components/product/QuantityInput';
import { LinkButton, Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { Img } from '@/components/ui/Img';
import { StockBadge } from '@/components/product/StockBadge';

export function CartView() {
  const t = useTranslations('cart');
  const tc = useTranslations('common');
  const tp = useTranslations('product');
  const { lines, ready, setQty, remove, clear } = useCart();
  const { data, loading, error } = usePricedCart(lines, ready);

  if (!ready) return <Spinner label={tc('loading')} />;
  if (!lines.length) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-6" />}
        title={t('empty')}
        description={t('emptyHint')}
        action={<LinkButton href="/san-pham">{t('continue')}</LinkButton>}
      />
    );
  }

  const priced = new Map((data?.items ?? []).map((i) => [i.variantId, i]));
  const problemText = (l: PricedLine) => l.problems.map((p) => t(`problem_${p}`, { moq: l.moq }));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <section aria-label={t('title')} className="space-y-3">
        {lines.map((line) => {
          const p = priced.get(line.variantId);
          const problems = p ? problemText(p) : [];
          const name = p?.productName ?? line.productName ?? line.variantId;
          const slug = p?.productSlug || line.productSlug;
          const image = p?.image ?? line.image;
          return (
            <article key={line.variantId} className={cn('flex gap-4 rounded-card border bg-white p-4', problems.length ? 'border-red-200' : 'border-line')}>
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-brand-50 sm:size-24">
                {image ? <Img src={image} alt={name} fill sizes="96px" className="object-cover" /> : <ImageOff className="m-auto mt-7 size-6 text-brand-300" aria-hidden />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-medium leading-snug text-ink">{slug ? <Link href={`/san-pham/${slug}`} className="hover:text-brand-700">{name}</Link> : name}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {p?.variantName ?? line.variantName}
                      {p?.sku && <> · SKU {p.sku}</>}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(line.variantId)}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-brand-400"
                    aria-label={t('removeItem', { name })}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <QuantityInput value={line.qty} onChange={(v) => setQty(line.variantId, v)} min={p?.moq ?? 1} invalid={p?.problems.includes('BELOW_MOQ')} label={`${tp('quantity')}: ${name}`} />
                    {p && <StockBadge status={p.stockStatus} className="hidden sm:inline-flex" />}
                  </div>
                  <div className="text-right">
                    {p ? (
                      <>
                        <p className="font-semibold text-ink">{p.lineTotal == null ? tc('contactPrice') : formatVnd(p.lineTotal)}</p>
                        {p.unitPrice != null && <p className="text-xs text-muted">{formatVnd(p.unitPrice)} × {p.qty}</p>}
                      </>
                    ) : (
                      <span className="text-xs text-muted">{t('pricing')}</span>
                    )}
                  </div>
                </div>
                {problems.length > 0 && (
                  <ul className="mt-3 space-y-1" role="alert">
                    {problems.map((msg) => (
                      <li key={msg} className="flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="size-3.5" aria-hidden /> {msg}
                        {p?.problems.includes('BELOW_MOQ') && msg === t('problem_BELOW_MOQ', { moq: p.moq }) && (
                          <button type="button" onClick={() => setQty(line.variantId, p.moq)} className="ml-1 font-medium text-brand-700 underline">
                            {t('fixMoq')}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          );
        })}
        <div className="flex justify-between pt-2">
          <Link href="/san-pham" className="text-sm font-medium text-brand-700 hover:underline">
            ← {t('continue')}
          </Link>
          <button type="button" onClick={clear} className="text-sm text-muted hover:text-red-600">
            {t('clear')}
          </button>
        </div>
      </section>

      <aside className="h-fit rounded-card border border-line bg-white p-6 lg:sticky lg:top-40" aria-busy={loading}>
        <h2 className="text-lg font-semibold">{t('summary')}</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t('subtotal')}</dt>
            <dd className="font-medium">{data ? formatVnd(data.subtotal) : '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t('shipping')}</dt>
            <dd className="text-muted">{t('shippingNote')}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base">
            <dt className="font-semibold">{t('total')}</dt>
            <dd className={cn('font-bold text-brand-700', loading && 'opacity-50')}>{data ? formatVnd(data.subtotal) : '—'}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-muted">{t('serverPriced')}</p>
        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        {data && !data.canOrder && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{data.canRequestQuote ? t('cannotOrder') : t('cannotQuote')}</p>}
        <div className="mt-5 space-y-2">
          {data?.canOrder && !loading ? (
            <LinkButton href="/thanh-toan" size="lg" className="w-full">
              {t('checkout')}
            </LinkButton>
          ) : (
            <Button size="lg" className="w-full" disabled>
              {t('checkout')}
            </Button>
          )}
          {data?.canRequestQuote && !loading ? (
            <LinkButton href="/thanh-toan?mode=rfq" variant="outline" size="lg" className="w-full">
              {t('requestQuote')}
            </LinkButton>
          ) : (
            <Button variant="outline" size="lg" className="w-full" disabled>
              {t('requestQuote')}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
