'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { FileText, Info, ShoppingBag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { resolveUnitPrice } from '@b2b/shared';
import type { ProductDetail, ProductVariant } from '@/lib/types';
import { useCart } from '@/providers/CartProvider';
import { formatVnd, cn } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { QuantityInput } from './QuantityInput';
import { StockBadge } from './StockBadge';

/** Variant selector + tier table + MOQ-enforced quantity + add to cart / request quote. Price shown is a preview only. */
export function ProductPurchase({ product }: Readonly<{ product: ProductDetail }>) {
  const t = useTranslations('product');
  const tc = useTranslations('common');
  const router = useRouter();
  const { add } = useCart();
  const variants = product.variants;
  const [variantId, setVariantId] = useState(variants[0]?.id);
  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const [qty, setQty] = useState(variant?.moq ?? 1);

  const unitPrice = useMemo(() => (variant ? resolveUnitPrice({ basePrice: variant.basePrice, moq: variant.moq, tiers: variant.priceTiers }, qty) : null), [variant, qty]);

  if (!variant) return null;
  const belowMoq = qty < variant.moq;
  const outOfStock = variant.stockStatus === 'OUT_OF_STOCK';
  const priceOnRequest = variant.basePrice == null;
  const canAdd = !belowMoq && !outOfStock && !priceOnRequest;

  const selectVariant = (v: ProductVariant) => {
    setVariantId(v.id);
    setQty((q) => Math.max(q, v.moq));
  };

  const toCart = () => ({
    variantId: variant.id,
    qty,
    productName: product.name,
    productSlug: product.slug,
    variantName: variant.name,
    image: product.images[0]?.url ?? product.image?.url ?? null,
  });

  const addToCart = () => {
    if (belowMoq) return toast.error(t('belowMoq', { moq: variant.moq }));
    add(toCart());
    toast.success(t('added'), { action: { label: t('viewCart'), onClick: () => router.push('/gio-hang') } });
  };

  const requestQuote = () => {
    if (belowMoq) return toast.error(t('belowMoq', { moq: variant.moq }));
    add(toCart());
    router.push('/thanh-toan?mode=rfq');
  };

  const priceable = { basePrice: variant.basePrice, moq: variant.moq, tiers: variant.priceTiers };
  const tiers = [
    { minQty: variant.moq, unitPrice: resolveUnitPrice(priceable, variant.moq) },
    ...variant.priceTiers.filter((x) => x.minQty > variant.moq).sort((a, b) => a.minQty - b.minQty),
  ];
  const activeTier = [...tiers].reverse().find((x) => qty >= x.minQty);

  return (
    <div className="space-y-6">
      {variants.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">{t('variant')}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <label
                key={v.id}
                className={cn(
                  'cursor-pointer rounded-xl border px-4 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-400',
                  v.id === variant.id ? 'border-brand-500 bg-brand-50 font-medium text-brand-800' : 'border-line bg-white hover:border-brand-300',
                  v.stockStatus === 'OUT_OF_STOCK' && 'opacity-60',
                )}
              >
                <input type="radio" name="variant" value={v.id} checked={v.id === variant.id} onChange={() => selectVariant(v)} className="sr-only" />
                {v.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span>
          {t('sku')}: <span className="font-medium text-ink">{variant.sku}</span>
        </span>
        <StockBadge status={variant.stockStatus} />
        <span className="rounded-md bg-brand-50 px-2 py-0.5 font-medium text-brand-700">{t('moqLong', { moq: variant.moq, unit: variant.unit })}</span>
      </div>

      <div className="rounded-2xl bg-brand-50/60 p-5 ring-1 ring-line">
        <p className="text-xs text-muted">{t('unitPrice')}</p>
        <p key={unitPrice} className="mt-1 animate-fade text-3xl font-bold tabular-nums text-brand-700">
          {unitPrice == null ? tc('contactPrice') : formatVnd(unitPrice)}
          {unitPrice != null && <span className="ml-1 text-sm font-normal text-muted">{t('perUnit', { unit: variant.unit })}</span>}
        </p>

        {variant.basePrice != null && tiers.length > 1 && (
          <div className="mt-4">
            <h2 className="mb-2 text-sm font-semibold text-ink">{t('tierTable')}</h2>
            <table className="w-full overflow-hidden rounded-xl text-sm tabular-nums">
              <thead>
                <tr className="bg-brand-100/60 text-left text-xs uppercase tracking-wide text-brand-800">
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {t('tierQty')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    {t('tierPrice')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((tier) => (
                  <tr key={tier.minQty} className={cn('border-t border-line bg-white transition-colors duration-300', activeTier?.minQty === tier.minQty && 'bg-brand-50 font-semibold text-brand-800')}>
                    <td className="px-3 py-2">{t('tierFrom', { qty: tier.minQty, unit: variant.unit })}</td>
                    <td className="px-3 py-2 text-right">{tier.unitPrice == null ? tc('contactPrice') : formatVnd(tier.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <label htmlFor="qty" className="text-sm font-medium text-ink">
            {t('quantity')}
          </label>
          <QuantityInput id="qty" value={qty} onChange={setQty} min={variant.moq} invalid={belowMoq} />
          {unitPrice != null && !belowMoq && (
            <p className="text-sm text-muted">
              {t('lineTotal')}: <span className="font-semibold tabular-nums text-ink">{formatVnd(unitPrice * qty)}</span>
            </p>
          )}
        </div>
        {belowMoq && (
          <p className="text-sm text-red-600" role="alert">
            {t('belowMoq', { moq: variant.moq })}
          </p>
        )}
        {outOfStock && <p className="text-sm text-amber-700">{t('outOfStock')}</p>}
        {priceOnRequest && <p className="text-sm text-amber-700">{t('priceOnRequest')}</p>}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" className="flex-1" onClick={addToCart} disabled={!canAdd}>
          <ShoppingBag className="size-5" aria-hidden />
          {t('addToCart')}
        </Button>
        <Button size="lg" variant="outline" className="flex-1" onClick={requestQuote} disabled={belowMoq}>
          <FileText className="size-5" aria-hidden />
          {t('requestQuote')}
        </Button>
      </div>
      <p className="flex items-start gap-2 text-xs text-muted">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t('previewNote')}{' '}
        <Link href="/gio-hang" className="font-medium text-brand-700 hover:underline">
          {t('viewCart')}
        </Link>
      </p>
    </div>
  );
}
