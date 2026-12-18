import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/server-api';
import type { ProductCard, ProductDetail } from '@/lib/types';
import { SITE_URL } from '@/lib/site';
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs';
import { RichText } from '@/components/ui/RichText';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ProductPurchase } from '@/components/product/ProductPurchase';
import { ProductGrid } from '@/components/product/ProductCard';
import Link from 'next/link';
import { BadgeCheck, MessageCircle, Truck } from 'lucide-react';

type Props = { params: Promise<{ slug: string }> };

const getProduct = (slug: string) => serverApi<ProductDetail>(`/store/products/${encodeURIComponent(slug)}`, { revalidate: 60 });
function stripTags(html: string): string {
  let out = '';
  let pos = 0;
  for (;;) {
    const open = html.indexOf('<', pos);
    if (open === -1) break;
    if (html[open + 1] === '>') {
      out += html.slice(pos, open + 2);
      pos = open + 2;
      continue;
    }
    const close = html.indexOf('>', open + 1);
    if (close === -1) break;
    out += html.slice(pos, open) + ' ';
    pos = close + 1;
  }
  return out + html.slice(pos);
}

const plain = (html: string | null | undefined) => stripTags(html ?? '').split(/\s/).filter(Boolean).join(' ');

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: 'Không tìm thấy sản phẩm', robots: { index: false } };
  const description = p.seoDescription || p.shortDescription || plain(p.description).slice(0, 160) || undefined;
  const images = p.images.length ? p.images.slice(0, 4).map((i) => ({ url: i.url, alt: i.alt })) : undefined;
  return {
    title: p.seoTitle || p.name,
    description,
    alternates: { canonical: `/san-pham/${p.slug}` },
    openGraph: { title: p.seoTitle || p.name, description, images, type: 'website' },
  };
}

const AVAILABILITY = {
  IN_STOCK: 'https://schema.org/InStock',
  LOW_STOCK: 'https://schema.org/LimitedAvailability',
  OUT_OF_STOCK: 'https://schema.org/OutOfStock',
  PRE_ORDER: 'https://schema.org/PreOrder',
} as const;

export default async function ProductPage({ params }: Readonly<Props>) {
  const { slug } = await params;
  const [p, related, t, tc, tl] = await Promise.all([
    getProduct(slug),
    serverApi<ProductCard[]>(`/store/products/${encodeURIComponent(slug)}/related`, { revalidate: 300 }),
    getTranslations('product'),
    getTranslations('common'),
    getTranslations('listing'),
  ]);
  if (!p) notFound();

  const crumbs: Crumb[] = [
    { label: tc('home'), href: '/' },
    { label: tl('title'), href: '/san-pham' },
    ...(p.category.parent ? [{ label: p.category.parent.name, href: `/danh-muc/${p.category.parent.slug}` }] : []),
    { label: p.category.name, href: `/danh-muc/${p.category.slug}` },
    { label: p.name },
  ];

  const prices = p.variants.flatMap((v) => [v.basePrice, ...v.priceTiers.map((x) => x.unitPrice)]).filter((x): x is number => x != null);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.seoDescription || p.shortDescription || plain(p.description).slice(0, 300) || undefined,
    image: p.images.map((i) => i.url),
    sku: p.variants[0]?.sku,
    brand: p.brand ? { '@type': 'Brand', name: p.brand.name } : undefined,
    category: p.category.name,
    url: `${SITE_URL}/san-pham/${p.slug}`,
    offers: prices.length
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'VND',
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: p.variants.length,
          availability: AVAILABILITY[p.stockStatus],
          eligibleQuantity: p.minMoq ? { '@type': 'QuantitativeValue', minValue: p.minMoq } : undefined,
        }
      : undefined,
  };

  const specs = [
    ...(p.brand ? [{ name: t('brand'), value: p.brand.name, href: `/thuong-hieu/${p.brand.slug}` }] : []),
    ...(p.origin || p.brand?.origin ? [{ name: t('origin'), value: (p.origin || p.brand?.origin)! }] : []),
    { name: t('category'), value: p.category.name, href: `/danh-muc/${p.category.slug}` },
    ...p.attributes.map((a) => ({ name: a.name, value: a.value })),
  ] as { name: string; value: string; href?: string }[];

  const promises = [
    { icon: BadgeCheck, label: t('promiseGenuine') },
    { icon: Truck, label: t('promiseShipping') },
    { icon: MessageCircle, label: t('promiseSupport') },
  ];

  return (
    <div className="container-page pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll('<', String.raw`\u003c`) }} />
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={p.images} name={p.name} />
        <div>
          {p.brand && (
            <Link href={`/thuong-hieu/${p.brand.slug}`} className="text-xs font-semibold uppercase tracking-wider text-brand-500 hover:text-brand-700">
              {p.brand.name}
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{p.name}</h1>
          {p.shortDescription && <p className="mt-3 text-sm leading-relaxed text-muted">{p.shortDescription}</p>}
          <div className="mt-6">
            <ProductPurchase product={p} />
          </div>
          <ul className="mt-6 grid gap-3 border-t border-line pt-6 text-sm sm:grid-cols-3">
            {promises.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2.5 text-ink/80">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700" aria-hidden>
                  <Icon className="size-4" strokeWidth={1.75} />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          {p.description && (
            <section className="rounded-card border border-line bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold">{t('description')}</h2>
              <RichText html={p.description} />
            </section>
          )}
          {p.ingredients && (
            <section className="rounded-card border border-line bg-white p-6">
              <h2 className="mb-3 text-lg font-semibold">{t('ingredients')}</h2>
              <p className="whitespace-pre-line text-sm leading-7 text-ink/90">{p.ingredients}</p>
            </section>
          )}
          {p.usage && (
            <section className="rounded-card border border-line bg-white p-6">
              <h2 className="mb-3 text-lg font-semibold">{t('usage')}</h2>
              <p className="whitespace-pre-line text-sm leading-7 text-ink/90">{p.usage}</p>
            </section>
          )}
        </div>
        <aside className="h-fit rounded-card border border-line bg-white p-6 lg:sticky lg:top-40">
          <h2 className="mb-3 text-lg font-semibold">{t('specs')}</h2>
          <dl className="divide-y divide-line text-sm">
            {specs.map((s) => (
              <div key={s.name} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">{s.name}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-ink">
                  {s.href ? (
                    <Link href={s.href} className="text-brand-700 underline-offset-2 hover:underline">
                      {s.value}
                    </Link>
                  ) : (
                    s.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      {related && related.length > 0 && (
        <section className="mt-16">
          <SectionHeading title={t('related')} href={`/danh-muc/${p.category.slug}`} linkLabel={tc('viewAll')} />
          <ProductGrid products={related.slice(0, 8)} />
        </section>
      )}
    </div>
  );
}
