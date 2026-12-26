import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ImageOff, Star } from 'lucide-react';
import { Reveal } from '@b2b/ui';
import type { ProductCard as ProductCardData } from '@/lib/types';
import { Img } from '@/components/ui/Img';
import { Price } from './Price';
import { StockBadge } from './StockBadge';

export function ProductCard({ product, priority }: Readonly<{ product: ProductCardData; priority?: boolean }>) {
  const t = useTranslations('product');
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-white transition-[translate,border-color,box-shadow] duration-300 ease-soft hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-xl hover:shadow-brand-900/[0.07] motion-reduce:hover:translate-y-0">
      <div className="sheen aspect-square bg-brand-50">
        {product.image ? (
          <Img
            src={product.image.url}
            alt={product.image.alt}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 50vw"
            className="object-cover transition-transform duration-700 ease-soft group-hover:scale-110 motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="grid size-full place-items-center text-brand-300">
            <ImageOff className="size-8" aria-hidden />
            <span className="sr-only">{t('noImage')}</span>
          </div>
        )}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          <StockBadge status={product.stockStatus} className="bg-white/90 backdrop-blur" />
          {product.isFeatured && (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-brand-800 px-2 py-0.5 text-[11px] font-semibold text-white">
              <Star className="size-3 fill-gold-400 text-gold-400" aria-hidden />
              {t('featured')}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {product.brand && <p className="mb-1 truncate text-[11px] font-medium uppercase tracking-wider text-brand-500">{product.brand.name}</p>}
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-ink transition-colors group-hover:text-brand-700">
          <Link href={`/san-pham/${product.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:rounded-card after:focus-visible:ring-2 after:focus-visible:ring-brand-400">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto pt-3">
          <Price value={product.priceFrom} prefix={product.priceFrom != null ? t('from') : undefined} size="md" />
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            {product.minMoq != null && <span className="rounded-md bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">{t('moq', { moq: product.minMoq })}</span>}
            {product.variantCount > 1 && <span>{t('variants', { count: product.variantCount })}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: Readonly<{ products: ProductCardData[]; priorityCount?: number }>) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <Reveal as="li" key={p.id} delay={(i % 4) * 80}>
          <ProductCard product={p} priority={i < priorityCount} />
        </Reveal>
      ))}
    </ul>
  );
}
