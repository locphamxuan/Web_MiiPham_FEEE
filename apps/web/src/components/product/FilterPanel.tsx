import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { Brand, CategoryNode, Facet } from '@/lib/types';
import { buttonClass } from '@/components/ui/Button';
import { inputClass } from '@/components/ui/Field';
import { cn } from '@/lib/format';

export interface ListingFilters {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  featured?: string;
  sort?: string;
  /** Attribute filters by facet key, values joined with "|". */
  [facet: string]: string | undefined;
}

const row = 'flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-50';

function Group({ title, children, scroll }: Readonly<{ title: string; children: React.ReactNode; scroll?: boolean }>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">{title}</legend>
      <div className={cn('space-y-1', scroll && 'max-h-72 overflow-y-auto pr-1')}>{children}</div>
    </fieldset>
  );
}

function CheckRow({ name, value, label, hint, checked }: Readonly<{ name: string; value: string; label: string; hint?: string | number | null; checked: boolean }>) {
  return (
    <label className={row}>
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="accent-brand-600" />
      <span className="flex-1">{label}</span>
      {hint != null && <span className="text-xs tabular-nums text-muted">{hint}</span>}
    </label>
  );
}

function CategoryGroup({ categories, selected }: Readonly<{ categories: CategoryNode[]; selected?: string }>) {
  const t = useTranslations('listing');
  const flat = categories.flatMap((c) => [{ ...c, child: false }, ...c.children.map((s) => ({ ...s, child: true }))]);
  return (
    <Group title={t('category')} scroll>
      <label className={row}>
        <input type="radio" name="category" value="" defaultChecked={!selected} className="accent-brand-600" />
        {t('allCategories')}
      </label>
      {flat.map((c) => (
        <label key={c.slug} className={cn(row, c.child ? 'pl-6 text-muted' : 'font-medium')}>
          <input type="radio" name="category" value={c.slug} defaultChecked={selected === c.slug} className="accent-brand-600" />
          {c.name}
        </label>
      ))}
    </Group>
  );
}

/** Filter fields of the product listing; they are submitted by <ListingForm>. */
export function FilterPanel({
  filters,
  categories,
  brands,
  facets,
  clearHref,
}: Readonly<{ filters: ListingFilters; categories: CategoryNode[]; brands: Brand[]; facets: Facet[]; clearHref?: string }>) {
  const t = useTranslations('listing');
  const picked = (key: string, separator: string) => new Set((filters[key] ?? '').split(separator).filter(Boolean));
  const pickedBrands = picked('brand', ',');
  return (
    <div className="space-y-6">
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      {filters.featured && <input type="hidden" name="featured" value="true" />}
      {categories.length > 0 && <CategoryGroup categories={categories} selected={filters.category} />}
      {facets.map((f) => {
        const pickedValues = picked(f.key, '|');
        return (
          <Group key={f.key} title={f.label} scroll>
            {f.values.map((v) => (
              <CheckRow key={v.value} name={f.key} value={v.value} label={v.value} hint={v.count} checked={pickedValues.has(v.value)} />
            ))}
          </Group>
        );
      })}
      {brands.length > 0 && (
        <Group title={t('brand')}>
          {brands.map((b) => (
            <CheckRow key={b.slug} name="brand" value={b.slug} label={b.name} hint={b.origin} checked={pickedBrands.has(b.slug)} />
          ))}
        </Group>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">{t('price')}</legend>
        <div className="flex items-center gap-2">
          <input name="minPrice" type="number" inputMode="numeric" min={0} aria-label={t('minPrice')} placeholder={t('minPrice')} defaultValue={filters.minPrice} className={inputClass} />
          <span className="text-muted" aria-hidden>
            –
          </span>
          <input name="maxPrice" type="number" inputMode="numeric" min={0} aria-label={t('maxPrice')} placeholder={t('maxPrice')} defaultValue={filters.maxPrice} className={inputClass} />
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
        {clearHref && (
          <Link href={clearHref} className={buttonClass('ghost', 'sm')}>
            {t('clear')}
          </Link>
        )}
      </div>
    </div>
  );
}
