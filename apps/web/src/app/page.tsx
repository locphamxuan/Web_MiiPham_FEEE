import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { BadgePercent, FileText, Layers, ShieldCheck } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Banner, CategoryNode, Paginated, PostSummary, ProductCard } from '@/lib/types';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { ProductGrid } from '@/components/product/ProductCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { LinkButton } from '@/components/ui/Button';
import { Img } from '@/components/ui/Img';
import { formatDate } from '@/lib/format';

export const revalidate = 60;

export default async function HomePage() {
  const [t, tc, banners, categories, featured, latest, posts] = await Promise.all([
    getTranslations('home'),
    getTranslations('common'),
    serverApi<Banner[]>('/store/banners'),
    serverApi<CategoryNode[]>('/store/categories', { revalidate: 300 }),
    serverApi<Paginated<ProductCard>>('/store/products', { query: { featured: 'true', pageSize: 8 } }),
    serverApi<Paginated<ProductCard>>('/store/products', { query: { sort: 'newest', pageSize: 8 } }),
    serverApi<Paginated<PostSummary>>('/store/posts'),
  ]);

  const featuredCats = (categories ?? []).filter((c) => c.isFeatured);
  const cats = featuredCats.length ? featuredCats : (categories ?? []).slice(0, 6);
  const values = [
    { Icon: Layers, title: t('valueMoqTitle'), desc: t('valueMoqDesc') },
    { Icon: BadgePercent, title: t('valueTierTitle'), desc: t('valueTierDesc') },
    { Icon: FileText, title: t('valueQuoteTitle'), desc: t('valueQuoteDesc') },
    { Icon: ShieldCheck, title: t('valueGenuineTitle'), desc: t('valueGenuineDesc') },
  ];

  return (
    <div className="container-page space-y-16 pt-6 sm:pt-8">
      <h1 className="sr-only">
        {tc('brand')} – {tc('tagline')}
      </h1>
      {banners && banners.length > 0 ? (
        <HeroCarousel banners={banners} ctaLabel={t('shopNow')} />
      ) : (
        <section className="rounded-[1.75rem] bg-gradient-to-br from-brand-100 via-brand-50 to-white px-6 py-16 text-center sm:py-24">
          <p className="text-3xl font-bold text-brand-800 sm:text-5xl">{tc('tagline')}</p>
          <LinkButton href="/san-pham" size="lg" className="mt-8">
            {t('shopNow')}
          </LinkButton>
        </section>
      )}

      <section aria-labelledby="values" className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <h2 id="values" className="sr-only">
          {t('whyUs')}
        </h2>
        {values.map(({ Icon, title, desc }) => (
          <div key={title} className="rounded-card border border-line bg-white p-4 sm:p-6">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <Icon className="size-5" aria-hidden />
            </span>
            <h3 className="mt-4 font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{desc}</p>
          </div>
        ))}
      </section>

      {cats.length > 0 && (
        <section>
          <SectionHeading title={t('featuredCategories')} href="/san-pham" linkLabel={tc('viewAll')} />
          <ul className="grid grid-cols-3 gap-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-6">
            {cats.map((c) => (
              <li key={c.slug}>
                <Link href={`/danh-muc/${c.slug}`} className="group block rounded-card text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400">
                  <div className="relative mx-auto aspect-square overflow-hidden rounded-full border-4 border-white bg-brand-100 shadow-sm ring-1 ring-line transition group-hover:ring-brand-300">
                    {c.imageUrl ? (
                      <Img src={c.imageUrl} alt="" fill sizes="160px" className="object-cover transition duration-500 group-hover:scale-110" />
                    ) : (
                      <span className="grid size-full place-items-center text-2xl font-bold text-brand-400">{c.name.charAt(0)}</span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-medium text-ink group-hover:text-brand-700">{c.name}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured && featured.items.length > 0 && (
        <section>
          <SectionHeading title={t('featuredProducts')} href="/san-pham?featured=true" linkLabel={tc('viewAll')} />
          <ProductGrid products={featured.items} priorityCount={4} />
        </section>
      )}

      {latest && latest.items.length > 0 && (
        <section>
          <SectionHeading title={t('newProducts')} href="/san-pham?sort=newest" linkLabel={tc('viewAll')} />
          <ProductGrid products={latest.items} />
        </section>
      )}

      <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-brand-700 to-brand-900 px-6 py-12 text-white sm:px-12">
        <div className="absolute -right-16 -top-16 size-64 rounded-full bg-brand-500/30 blur-2xl" aria-hidden />
        <div className="relative max-w-2xl">
          <h2 className="text-2xl font-bold sm:text-3xl">{t('ctaTitle')}</h2>
          <p className="mt-3 text-brand-100">{t('ctaDesc')}</p>
          <LinkButton href="/san-pham" variant="secondary" size="lg" className="mt-6 bg-white text-brand-800 hover:bg-brand-50">
            {t('ctaButton')}
          </LinkButton>
        </div>
      </section>

      {posts && posts.items.length > 0 && (
        <section>
          <SectionHeading title={t('latestNews')} href="/tin-tuc" linkLabel={tc('viewAll')} />
          <ul className="grid gap-5 md:grid-cols-3">
            {posts.items.slice(0, 3).map((p) => (
              <li key={p.slug} className="overflow-hidden rounded-card border border-line bg-white">
                <Link href={`/tin-tuc/${p.slug}`} className="group block">
                  <div className="relative aspect-[16/9] bg-brand-50">{p.coverUrl && <Img src={p.coverUrl} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />}</div>
                  <div className="p-4">
                    <p className="text-xs text-muted">{formatDate(p.publishedAt)}</p>
                    <h3 className="mt-1 line-clamp-2 font-semibold text-ink group-hover:text-brand-700">{p.title}</h3>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
