import type { MetadataRoute } from 'next';
import { serverApi } from '@/lib/server-api';
import type { CategoryNode, Paginated, PostSummary } from '@/lib/types';
import { POLICY_PAGES, SITE_URL } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, brands, posts] = await Promise.all([
    serverApi<{ slug: string; updatedAt: string }[]>('/store/sitemap/products', { revalidate: 3600 }),
    serverApi<CategoryNode[]>('/store/categories', { revalidate: 3600 }),
    serverApi<{ slug: string }[]>('/store/brands', { revalidate: 3600 }),
    serverApi<Paginated<PostSummary>>('/store/posts', { revalidate: 3600 }),
  ]);
  const flat = (nodes: CategoryNode[]): CategoryNode[] => nodes.flatMap((n) => [n, ...flat(n.children)]);
  const url = (path: string) => `${SITE_URL}${path}`;
  return [
    { url: url('/'), changeFrequency: 'daily', priority: 1 },
    { url: url('/san-pham'), changeFrequency: 'daily', priority: 0.9 },
    { url: url('/tin-tuc'), changeFrequency: 'weekly', priority: 0.5 },
    { url: url('/tra-cuu-don-hang'), changeFrequency: 'yearly', priority: 0.2 },
    ...flat(categories ?? []).map((c) => ({ url: url(`/danh-muc/${c.slug}`), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...(brands ?? []).map((b) => ({ url: url(`/thuong-hieu/${b.slug}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
    ...(products ?? []).map((p) => ({ url: url(`/san-pham/${p.slug}`), lastModified: p.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...POLICY_PAGES.map((p) => ({ url: url(`/trang/${p.slug}`), changeFrequency: 'yearly' as const, priority: 0.3 })),
    ...(posts?.items ?? []).map((p) => ({ url: url(`/tin-tuc/${p.slug}`), lastModified: p.publishedAt ?? undefined, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];
}
