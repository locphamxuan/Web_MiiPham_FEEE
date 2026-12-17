import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FileX } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Rfq } from '@/lib/types';
import { RfqDetailView } from '@/components/order/RfqDetailView';
import { EmptyState } from '@/components/ui/EmptyState';
import { LinkButton } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Yêu cầu báo giá', robots: { index: false } };

/** Secret-link RFQ page (link sent by email: /yeu-cau-bao-gia/<code>?t=<accessToken>). */
export default async function RfqPage({ params, searchParams }: Readonly<{ params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [{ code }, sp, t, tc] = await Promise.all([params, searchParams, getTranslations('rfq'), getTranslations('errors')]);
  const token = typeof sp.t === 'string' ? sp.t : '';
  const rfq = token ? await serverApi<Rfq>(`/store/rfqs/${encodeURIComponent(code)}`, { query: { t: token }, revalidate: 0 }) : null;
  return (
    <div className="container-page max-w-4xl pt-8">
      {rfq ? <RfqDetailView rfq={rfq} /> : <EmptyState icon={<FileX className="size-6" />} title={t('notFound')} action={<LinkButton href="/">{tc('backHome')}</LinkButton>} />}
    </div>
  );
}
