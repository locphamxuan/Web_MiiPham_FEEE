import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Newspaper } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Paginated, PostSummary } from '@/lib/types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Img } from '@/components/ui/Img';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Tin tức',
  description: 'Tin tức, xu hướng làm đẹp và kiến thức kinh doanh mỹ phẩm sỉ.',
  alternates: { canonical: '/tin-tuc' },
};

export default async function NewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(typeof sp.page === 'string' && /^\d+$/.test(sp.page) ? sp.page : 1));
  const [t, tc, data] = await Promise.all([getTranslations('cms'), getTranslations('common'), serverApi<Paginated<PostSummary>>('/store/posts', { query: { page } })]);
  const posts = data?.items ?? [];
  return (
    <div className="container-page pt-8">
      <Breadcrumbs items={[{ label: tc('home'), href: '/' }, { label: t('news') }]} />
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('news')}</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">{t('newsDesc')}</p>
      <div className="mt-8">
        {posts.length === 0 ? (
          <EmptyState icon={<Newspaper className="size-6" />} title={t('noPosts')} />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <article className="group relative h-full overflow-hidden rounded-card border border-line bg-white transition hover:shadow-lg hover:shadow-brand-900/5">
                  <div className="relative aspect-[16/9] bg-gradient-to-br from-brand-100 to-brand-50">
                    {p.coverUrl && <Img src={p.coverUrl} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />}
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-muted">{t('publishedAt', { date: formatDate(p.publishedAt) })}</p>
                    <h2 className="mt-1 line-clamp-2 text-lg font-semibold text-ink group-hover:text-brand-700">
                      <Link href={`/tin-tuc/${p.slug}`} className="after:absolute after:inset-0">
                        {p.title}
                      </Link>
                    </h2>
                    {p.excerpt && <p className="mt-2 line-clamp-3 text-sm text-muted">{p.excerpt}</p>}
                    <span className="mt-3 inline-block text-sm font-medium text-brand-700">{t('readMore')} →</span>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={page} totalPages={data.totalPages ?? 1} basePath="/tin-tuc" />}
      </div>
    </div>
  );
}
