import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Newspaper } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Paginated, PostSummary } from '@/lib/types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Reveal } from '@b2b/ui';
import { PostCard } from '@/components/post/PostCard';

export const metadata: Metadata = {
  title: 'Tin tức',
  description: 'Tin tức, xu hướng làm đẹp và kiến thức kinh doanh mỹ phẩm sỉ.',
  alternates: { canonical: '/tin-tuc' },
};

export default async function NewsPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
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
            {posts.map((p, i) => (
              <Reveal as="li" key={p.slug} delay={(i % 3) * 90}>
                <PostCard post={p} as="h2" readMore={t('readMore')} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              </Reveal>
            ))}
          </ul>
        )}
        {data && <Pagination page={page} totalPages={data.totalPages ?? 1} basePath="/tin-tuc" />}
      </div>
    </div>
  );
}
