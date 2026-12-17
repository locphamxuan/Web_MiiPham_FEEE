import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/server-api';
import type { CategoryNode } from '@/lib/types';
import { ProductListing, type SearchParams } from '@/components/product/ProductListing';
import type { Crumb } from '@/components/ui/Breadcrumbs';

/** Finds a category and its ancestors in the tree. */
function findPath(nodes: CategoryNode[], slug: string, trail: CategoryNode[] = []): CategoryNode[] | null {
  for (const n of nodes) {
    if (n.slug === slug) return [...trail, n];
    const found = findPath(n.children, slug, [...trail, n]);
    if (found) return found;
  }
  return null;
}

async function load(slug: string) {
  const tree = await serverApi<CategoryNode[]>('/store/categories', { revalidate: 300 });
  return tree ? findPath(tree, slug) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const path = await load(slug);
  const cat = path?.at(-1);
  if (!cat) return { title: 'Không tìm thấy danh mục' };
  return {
    title: `${cat.name} giá sỉ`,
    description: cat.description ?? `Mua sỉ ${cat.name} chính hãng – giá theo số lượng, MOQ rõ ràng, báo giá riêng cho đơn lớn.`,
    alternates: { canonical: `/danh-muc/${slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Readonly<{ params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> }>) {
  const [{ slug }, sp, tc, tl] = await Promise.all([params, searchParams, getTranslations('common'), getTranslations('listing')]);
  const path = await load(slug);
  const cat = path?.at(-1);
  if (!path || !cat) notFound();
  const crumbs: Crumb[] = [
    { label: tc('home'), href: '/' },
    { label: tl('title'), href: '/san-pham' },
    ...path.slice(0, -1).map((c) => ({ label: c.name, href: `/danh-muc/${c.slug}` })),
    { label: cat.name },
  ];
  return (
    <ProductListing
      searchParams={sp}
      basePath={`/danh-muc/${slug}`}
      title={cat.name}
      description={cat.description}
      breadcrumbs={crumbs}
      fixedCategory={slug}
      subcategories={cat.children}
    />
  );
}
