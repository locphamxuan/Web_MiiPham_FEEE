import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ProductListing, type SearchParams } from '@/components/product/ProductListing';

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const sp = await searchParams;
  const t = await getTranslations('listing');
  const q = typeof sp.q === 'string' ? sp.q : undefined;
  return {
    title: q ? t('searchResults', { q }) : t('title'),
    description: 'Mỹ phẩm, thực phẩm chức năng và sâm Hàn Quốc: mua lẻ từ 1 sản phẩm, giá sỉ theo số lượng.',
    alternates: { canonical: '/san-pham' },
    robots: q ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({ searchParams }: Readonly<{ searchParams: Promise<SearchParams> }>) {
  const [sp, t, tc] = await Promise.all([searchParams, getTranslations('listing'), getTranslations('common')]);
  return <ProductListing searchParams={sp} basePath="/san-pham" title={t('title')} breadcrumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]} />;
}
