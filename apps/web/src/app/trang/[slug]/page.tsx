import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/server-api';
import type { CmsPage } from '@/lib/types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { RichText } from '@/components/ui/RichText';
import { formatDate } from '@/lib/format';

type Props = { params: Promise<{ slug: string }> };
const getPage = (slug: string) => serverApi<CmsPage>(`/store/pages/${encodeURIComponent(slug)}`, { revalidate: 300 });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return { title: 'Không tìm thấy trang' };
  return { title: page.seoTitle || page.title, description: page.seoDescription ?? undefined, alternates: { canonical: `/trang/${slug}` } };
}

export default async function StaticPage({ params }: Readonly<Props>) {
  const { slug } = await params;
  const [page, tc] = await Promise.all([getPage(slug), getTranslations('common')]);
  if (!page) notFound();
  return (
    <div className="container-page max-w-3xl pt-8">
      <Breadcrumbs items={[{ label: tc('home'), href: '/' }, { label: page.title }]} />
      <article className="rounded-card border border-line bg-white p-6 sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{page.title}</h1>
        <p className="mt-2 text-xs text-muted">{formatDate(page.updatedAt)}</p>
        <RichText html={page.content} className="mt-6" />
      </article>
    </div>
  );
}
