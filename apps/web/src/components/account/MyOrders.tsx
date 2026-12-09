'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import type { Order, Paginated } from '@/lib/types';
import { formatDate, formatVnd } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { LinkButton, Button } from '@/components/ui/Button';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/order/StatusBadges';

export function MyOrders() {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Order> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    api<Paginated<Order>>('/store/me/orders', { query: { page } })
      .then((d) => alive && setData(d))
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('orders')}</h1>
      {error ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
      ) : !data ? (
        <Spinner label={tc('loading')} />
      ) : data.items.length === 0 ? (
        <EmptyState icon={<Package className="size-6" />} title={t('noOrders')} action={<LinkButton href="/san-pham">{tc('viewAll')}</LinkButton>} />
      ) : (
        <>
          <ul className="space-y-3">
            {data.items.map((o) => (
              <li key={o.code}>
                <Link
                  href={`/tai-khoan/don-hang/${o.code}?t=${o.accessToken}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-white p-4 transition hover:border-brand-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-brand-400"
                >
                  <div>
                    <p className="font-semibold text-ink">{o.code}</p>
                    <p className="text-xs text-muted">
                      {formatDate(o.createdAt, true)} · {t('itemsCount', { count: o.items.length })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={o.status} />
                    <PaymentStatusBadge status={o.paymentStatus} />
                    <span className="ml-2 font-semibold text-brand-700">{formatVnd(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label={tc('prev')}>
                <ChevronLeft className="size-4" aria-hidden />
              </Button>
              <span className="text-sm text-muted">
                {page} / {totalPages}
              </span>
              <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} aria-label={tc('next')}>
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
