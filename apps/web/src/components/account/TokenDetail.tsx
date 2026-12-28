'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import type { Order, Rfq } from '@/lib/types';
import { Spinner } from '@/components/ui/Spinner';
import { OrderDetailView } from '@/components/order/OrderDetailView';
import { RfqDetailView } from '@/components/order/RfqDetailView';

/** Account detail pages reuse the access-token endpoints (token comes from /store/me/orders|rfqs). */
export function TokenDetail({ kind, code, token }: Readonly<{ kind: 'order' | 'rfq'; code: string; token: string }>) {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const [data, setData] = useState<Order | Rfq | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const path = kind === 'order' ? `/store/orders/${encodeURIComponent(code)}` : `/store/rfqs/${encodeURIComponent(code)}`;
    api<Order | Rfq>(path, { query: { t: token } })
      .then((d) => alive && setData(d))
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [kind, code, token]);

  const renderContent = () => {
    if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>;
    if (!data) return <Spinner label={tc('loading')} />;
    if (kind === 'order') return <OrderDetailView order={data as Order} token={token} />;
    return <RfqDetailView rfq={data as Rfq} />;
  };

  const back = kind === 'order' ? { href: '/tai-khoan/don-hang', label: t('backToOrders') } : { href: '/tai-khoan/yeu-cau-bao-gia', label: t('backToRfqs') };
  return (
    <div className="space-y-4">
      <Link href={back.href} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {back.label}
      </Link>
      {renderContent()}
    </div>
  );
}
