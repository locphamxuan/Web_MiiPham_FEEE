import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FileX } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { PublicQuote } from '@/lib/types';
import { QuoteView } from '@/components/order/QuoteView';
import { EmptyState } from '@/components/ui/EmptyState';
import { LinkButton } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Báo giá', robots: { index: false } };

export default async function QuotePage({ params }: Readonly<{ params: Promise<{ token: string }> }>) {
  const [{ token }, t, te] = await Promise.all([params, getTranslations('quote'), getTranslations('errors')]);
  const quote = await serverApi<PublicQuote>(`/store/quotes/${encodeURIComponent(token)}`, { revalidate: 0 });
  return (
    <div className="container-page max-w-5xl pt-8">
      {quote ? <QuoteView quote={quote} token={token} /> : <EmptyState icon={<FileX className="size-6" />} title={t('notFound')} action={<LinkButton href="/">{te('backHome')}</LinkButton>} />}
    </div>
  );
}
