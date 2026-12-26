import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/server-api';
import type { Banner, Brand, CategoryNode, Paginated, PostSummary, ProductCard } from '@/lib/types';
import { Reveal } from '@b2b/ui';
import { BrandMarquee } from '@/components/home/BrandMarquee';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { CategoryCircles, HeroFallback, QuoteCta, ValueStrip } from '@/components/home/HomeSections';
import { PostCard } from '@/components/post/PostCard';
import { ProductGrid } from '@/components/product/ProductCard';
import { SectionHeading } from '@/components/ui/SectionHeading';

export const revalidate = 60;

export default async function HomePage() {
  const [t, tc, banners, categories, brands, featured, latest, posts] = await Promise.all([
    getTranslations('home'),
    getTranslations('common'),
    serverApi<Banner[]>('/store/banners'),
    serverApi<CategoryNode[]>('/store/categories', { revalidate: 300 }),
    serverApi<Brand[]>('/store/brands', { revalidate: 300 }),
    serverApi<Paginated<ProductCard>>('/store/products', { query: { featured: 'true', pageSize: 8 } }),
    serverApi<Paginated<ProductCard>>('/store/products', { query: { sort: 'newest', pageSize: 8 } }),
    serverApi<Paginated<PostSummary>>('/store/posts'),
  ]);

  const featuredCats = (categories ?? []).filter((c) => c.isFeatured);
  const cats = featuredCats.length ? featuredCats : (categories ?? []).slice(0, 6);

  return (
    <div className="container-page space-y-16 pt-6 sm:space-y-20 sm:pt-8">
      <h1 className="sr-only">
        {tc('brand')} – {tc('tagline')}
      </h1>
      <div className="space-y-5">
        {banners && banners.length > 0 ? <HeroCarousel banners={banners} ctaLabel={t('shopNow')} /> : <HeroFallback />}
        <ValueStrip />
      </div>

      {cats.length > 0 && (
        <section>
          <SectionHeading eyebrow={t('eyebrowCategories')} title={t('featuredCategories')} href="/san-pham" linkLabel={tc('viewAll')} />
          <CategoryCircles categories={cats} />
        </section>
      )}

      {brands && brands.length > 0 && <BrandMarquee brands={brands} />}

      {featured && featured.items.length > 0 && (
        <section>
          <SectionHeading eyebrow={t('eyebrowFeatured')} title={t('featuredProducts')} href="/san-pham?featured=true" linkLabel={tc('viewAll')} />
          <ProductGrid products={featured.items} priorityCount={4} />
        </section>
      )}

      {latest && latest.items.length > 0 && (
        <section>
          <SectionHeading eyebrow={t('eyebrowNew')} title={t('newProducts')} href="/san-pham?sort=newest" linkLabel={tc('viewAll')} />
          <ProductGrid products={latest.items} />
        </section>
      )}

      <QuoteCta />

      {posts && posts.items.length > 0 && (
        <section>
          <SectionHeading eyebrow={t('eyebrowNews')} title={t('latestNews')} href="/tin-tuc" linkLabel={tc('viewAll')} />
          <ul className="grid gap-5 md:grid-cols-3">
            {posts.items.slice(0, 3).map((p, i) => (
              <Reveal as="li" key={p.slug} delay={i * 100}>
                <PostCard post={p} sizes="(min-width: 768px) 33vw, 100vw" />
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
