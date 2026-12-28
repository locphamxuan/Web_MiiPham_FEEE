import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/server-api';
import type { Brand } from '@/lib/types';
import { ProductListing, type SearchParams } from '@/components/product/ProductListing';

async function load(slug: string) {
  const brands = await serverApi<Brand[]>('/store/brands', { revalidate: 300 });
  return brands?.find((b) => b.slug === slug) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const brand = await load(slug);
  if (!brand) return { title: 'Không tìm thấy thương hiệu' };
  const origin = brand.origin ? ' (' + brand.origin + ')' : '';
  return {
    title: `Thương hiệu ${brand.name}`,
    description: `Sản phẩm ${brand.name}${origin}: mua lẻ hoặc mua sỉ theo số lượng.`,
    alternates: { canonical: `/thuong-hieu/${slug}` },
  };
}

export default async function BrandPage({ params, searchParams }: Readonly<{ params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> }>) {
  const [{ slug }, sp, tc, tl] = await Promise.all([params, searchParams, getTranslations('common'), getTranslations('listing')]);
  const brand = await load(slug);
  if (!brand) notFound();
  return (
    <ProductListing
      searchParams={sp}
      basePath={`/thuong-hieu/${slug}`}
      title={brand.name}
      description={brand.origin ? `${tl('brand')} · ${brand.origin}` : null}
      breadcrumbs={[{ label: tc('home'), href: '/' }, { label: tl('title'), href: '/san-pham' }, { label: brand.name }]}
      fixedBrand={slug}
    />
  );
}
