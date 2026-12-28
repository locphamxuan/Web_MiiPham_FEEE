import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PackageX } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Order } from '@/lib/types';
import { OrderDetailView } from '@/components/order/OrderDetailView';
import { EmptyState } from '@/components/ui/EmptyState';
import { LinkButton } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Chi tiết đơn hàng', robots: { index: false } };

/** Secret-link order page (link sent by email: /don-hang/<code>?t=<accessToken>). */
export default async function OrderPage({ params, searchParams }: Readonly<{ params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [{ code }, sp, t] = await Promise.all([params, searchParams, getTranslations('order')]);
  const token = typeof sp.t === 'string' ? sp.t : '';
  const order = token ? await serverApi<Order>(`/store/orders/${encodeURIComponent(code)}`, { query: { t: token }, revalidate: 0 }) : null;
  return (
    <div className="container-page max-w-5xl pt-8">
      {order ? (
        <OrderDetailView order={order} token={token} />
      ) : (
        <EmptyState icon={<PackageX className="size-6" />} title={t('notFound')} action={<LinkButton href="/tra-cuu-don-hang">{t('lookupTitle')}</LinkButton>} />
      )}
    </div>
  );
}
