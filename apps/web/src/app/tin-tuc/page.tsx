import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Newspaper } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { POST_TOPIC_LABEL } from '@b2b/shared';
import { NEWS_TOPICS } from '@/lib/site';
import { cn } from '@/lib/format';
import type { Paginated, PostSummary } from '@/lib/types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Reveal } from '@b2b/ui';
import { PostCard } from '@/components/post/PostCard';

export const metadata: Metadata = {
  title: 'Tin tức',
  description: 'Kiến thức về mỹ phẩm, thực phẩm chức năng và sâm Hàn Quốc: cách chọn, cách dùng, cách bảo quản.',
  alternates: { canonical: '/tin-tuc' },
};

export default async function NewsPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const sp = await searchParams;
  const page = Math.max(1, Number(typeof sp.page === 'string' && /^\d+$/.test(sp.page) ? sp.page : 1));
  const current = NEWS_TOPICS.find((x) => x.slug === sp['chu-de']);
  const [t, tc, data] = await Promise.all([getTranslations('cms'), getTranslations('common'), serverApi<Paginated<PostSummary>>('/store/posts', { query: { page, topic: current?.topic } })]);
  const posts = data?.items ?? [];
  const tabs = [{ slug: undefined, label: t('allTopics') }, ...NEWS_TOPICS.map((x) => ({ slug: x.slug, label: POST_TOPIC_LABEL[x.topic] }))];
  return (
    <div className="container-page pt-8">
      <Breadcrumbs items={[{ label: tc('home'), href: '/' }, { label: t('news') }]} />
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('news')}</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">{t('newsDesc')}</p>
      <nav aria-label={t('topics')} className="mt-6 flex flex-wrap gap-2">
        {tabs.map(({ slug, label }) => {
          const active = slug === current?.slug;
          return (
            <Link
              key={label}
              href={slug ? `/tin-tuc?chu-de=${slug}` : '/tin-tuc'}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400',
                active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink hover:border-brand-300 hover:text-brand-700',
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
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
        {data && <Pagination page={page} totalPages={data.totalPages ?? 1} basePath="/tin-tuc" params={{ 'chu-de': current?.slug }} />}
      </div>
    </div>
  );
}
