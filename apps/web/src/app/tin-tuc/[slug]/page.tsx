import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/server-api';
import type { Post } from '@/lib/types';
import { POST_TOPIC_LABEL } from '@b2b/shared';
import { NEWS_TOPICS, SITE_URL } from '@/lib/site';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { RichText } from '@/components/ui/RichText';
import { Img } from '@/components/ui/Img';
import { LinkButton } from '@/components/ui/Button';
import { formatDate } from '@/lib/format';

type Props = { params: Promise<{ slug: string }> };
const getPost = (slug: string) => serverApi<Post>(`/store/posts/${encodeURIComponent(slug)}`, { revalidate: 120 });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: 'Không tìm thấy bài viết' };
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    alternates: { canonical: `/tin-tuc/${slug}` },
    openGraph: { type: 'article', title: post.title, description: post.excerpt ?? undefined, images: post.coverUrl ? [post.coverUrl] : undefined, publishedTime: post.publishedAt ?? undefined },
  };
}

export default async function PostPage({ params }: Readonly<Props>) {
  const { slug } = await params;
  const [post, t, tc] = await Promise.all([getPost(slug), getTranslations('cms'), getTranslations('common')]);
  if (!post) notFound();
  const topic = NEWS_TOPICS.find((x) => x.topic === post.topic);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt ?? undefined,
    image: post.coverUrl ? [post.coverUrl] : undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    mainEntityOfPage: `${SITE_URL}/tin-tuc/${post.slug}`,
  };
  return (
    <div className="container-page max-w-3xl pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll('<', String.raw`\u003c`) }} />
      <Breadcrumbs items={[{ label: tc('home'), href: '/' }, { label: t('news'), href: '/tin-tuc' }, { label: post.title }]} />
      <article>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
        <p className="mt-3 text-sm text-muted">{t('publishedAt', { date: formatDate(post.publishedAt) })}</p>
        {post.coverUrl && (
          <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-card bg-brand-50">
            <Img src={post.coverUrl} alt="" fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
          </div>
        )}
        {post.excerpt && <p className="mt-6 text-lg leading-relaxed text-ink/80">{post.excerpt}</p>}
        <RichText html={post.content} className="mt-6" />
        {topic && (
          <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6">
            <LinkButton href={`/danh-muc/${topic.slug}`}>{t('topicProducts', { topic: POST_TOPIC_LABEL[topic.topic] })}</LinkButton>
            <LinkButton href={`/tin-tuc?chu-de=${topic.slug}`} variant="outline">
              {t('topicPosts')}
            </LinkButton>
          </div>
        )}
      </article>
    </div>
  );
}
