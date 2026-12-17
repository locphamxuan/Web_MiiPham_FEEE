import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PackageSearch, SlidersHorizontal } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Brand, CategoryNode, Paginated, ProductCard } from '@/lib/types';
import { PRODUCT_SORTS } from '@/lib/site';
import { ProductGrid } from './ProductCard';
import { ListingForm } from './ListingForm';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/EmptyState';
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs';
import { inputClass } from '@/components/ui/Field';
import { buttonClass } from '@/components/ui/Button';
import { cn } from '@/lib/format';

export type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(',') : v)?.trim() || undefined;
const int = (v: string | undefined) => (v && /^\d+$/.test(v) ? v : undefined);

/** Shared SSR product listing for /san-pham, /danh-muc/[slug], /thuong-hieu/[slug]. Filters live in the URL. */
export async function ProductListing({
  searchParams,
  basePath,
  title,
  description,
  breadcrumbs,
  fixedCategory,
  fixedBrand,
  subcategories,
}: Readonly<{
  searchParams: SearchParams;
  basePath: string;
  title: string;
  description?: string | null;
  breadcrumbs: Crumb[];
  fixedCategory?: string;
  fixedBrand?: string;
  subcategories?: CategoryNode[];
}>) {
  const t = await getTranslations('listing');
  const sortRaw = one(searchParams.sort);
  const filters = {
    q: one(searchParams.q)?.slice(0, 100),
    category: fixedCategory ? undefined : one(searchParams.category),
    brand: fixedBrand ? undefined : one(searchParams.brand),
    minPrice: int(one(searchParams.minPrice)),
    maxPrice: int(one(searchParams.maxPrice)),
    inStock: one(searchParams.inStock) === 'true' ? 'true' : undefined,
    featured: one(searchParams.featured) === 'true' ? 'true' : undefined,
    sort: PRODUCT_SORTS.includes(sortRaw as never) ? sortRaw : undefined,
  };
  const page = Math.max(1, Number(int(one(searchParams.page)) ?? 1));

  const [data, categories, brands] = await Promise.all([
    serverApi<Paginated<ProductCard>>('/store/products', {
      query: { ...filters, category: fixedCategory ?? filters.category, brand: fixedBrand ?? filters.brand, page, pageSize: 24 },
      revalidate: 30,
    }),
    fixedCategory ? Promise.resolve(null) : serverApi<CategoryNode[]>('/store/categories', { revalidate: 300 }),
    fixedBrand ? Promise.resolve(null) : serverApi<Brand[]>('/store/brands', { revalidate: 300 }),
  ]);
  const selectedBrands = new Set((filters.brand ?? '').split(',').filter(Boolean));
  const hasFilters = Object.entries(filters).some(([k, v]) => k !== 'sort' && v);
  const items = data?.items ?? [];
  const totalPages = data ? (data.totalPages ?? Math.max(1, Math.ceil(data.total / data.pageSize))) : 1;
  const formId = 'listing-filters';

  const filterPanel = (
    <div className="space-y-6">
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      {filters.featured && <input type="hidden" name="featured" value="true" />}
      {categories && categories.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">{t('category')}</legend>
          <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-50">
              <input type="radio" name="category" value="" defaultChecked={!filters.category} className="accent-brand-600" />
              {t('allCategories')}
            </label>
            {categories.flatMap((c) => [c, ...c.children.map((s) => ({ ...s, child: true }))]).map((c) => (
              <label key={c.slug} className={cn('flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-50', 'child' in c && 'pl-6 text-muted')}>
                <input type="radio" name="category" value={c.slug} defaultChecked={filters.category === c.slug} className="accent-brand-600" />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {brands && brands.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">{t('brand')}</legend>
          <div className="space-y-1">
            {brands.map((b) => (
              <label key={b.slug} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-50">
                <input type="checkbox" name="brand" value={b.slug} defaultChecked={selectedBrands.has(b.slug)} className="accent-brand-600" />
                <span className="flex-1">{b.name}</span>
                {b.origin && <span className="text-xs text-muted">{b.origin}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">{t('price')}</legend>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="minPrice">
            {t('minPrice')}
          </label>
          <input id="minPrice" name="minPrice" type="number" inputMode="numeric" min={0} placeholder={t('minPrice')} defaultValue={filters.minPrice} className={inputClass} />
          <span className="text-muted" aria-hidden>
            –
          </span>
          <label className="sr-only" htmlFor="maxPrice">
            {t('maxPrice')}
          </label>
          <input id="maxPrice" name="maxPrice" type="number" inputMode="numeric" min={0} placeholder={t('maxPrice')} defaultValue={filters.maxPrice} className={inputClass} />
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" name="inStock" value="true" defaultChecked={!!filters.inStock} className="size-4 accent-brand-600" />
        {t('inStock')}
      </label>
      <div className="flex gap-2">
        <button type="submit" className={buttonClass('primary', 'sm', 'flex-1')}>
          {t('apply')}
        </button>
        {hasFilters && (
          <Link href={basePath} className={buttonClass('ghost', 'sm')}>
            {t('clear')}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={breadcrumbs} />
      <div className="mb-6 flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{filters.q ? t('searchResults', { q: filters.q }) : title}</h1>
        {description && <p className="max-w-3xl text-sm text-muted">{description}</p>}
        {subcategories && subcategories.length > 0 && (
          <nav aria-label={t('subcategories')} className="mt-2 flex flex-wrap gap-2">
            {subcategories.map((s) => (
              <Link key={s.slug} href={`/danh-muc/${s.slug}`} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm text-ink hover:border-brand-300 hover:text-brand-700">
                {s.name}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <ListingForm action={basePath} id={formId} className="grid gap-4 lg:grid-cols-[260px_1fr] lg:gap-8">
        <input type="checkbox" id="toggle-filters" className="peer sr-only" />
        <label
          htmlFor="toggle-filters"
          className="flex cursor-pointer items-center gap-2 rounded-card border border-line bg-white px-4 py-3 text-sm font-medium peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 lg:hidden"
        >
          <SlidersHorizontal className="size-4 text-brand-600" aria-hidden /> {t('showFilters')}
        </label>
        <aside className="hidden peer-checked:block lg:block">
          <div className="rounded-card border border-line bg-white p-5 lg:sticky lg:top-40">
            <h2 className="mb-4 flex items-center gap-2 font-semibold">
              <SlidersHorizontal className="size-4 text-brand-600" aria-hidden /> {t('filters')}
            </h2>
            {filterPanel}
          </div>
        </aside>

        <div className="min-w-0">

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {t('count', { count: data?.total ?? 0 })}
            </p>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">{t('sort')}</span>
              <select name="sort" defaultValue={filters.sort ?? 'newest'} className={cn(inputClass, 'w-auto py-2')}>
                {PRODUCT_SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`sort_${s}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {items.length ? (
            <ProductGrid products={items} priorityCount={4} />
          ) : (
            <EmptyState icon={<PackageSearch className="size-6" />} title={t('empty')} description={t('emptyHint')} />
          )}
          <Pagination page={page} totalPages={totalPages} basePath={basePath} params={{ ...filters }} />
        </div>
      </ListingForm>
    </div>
  );
}
