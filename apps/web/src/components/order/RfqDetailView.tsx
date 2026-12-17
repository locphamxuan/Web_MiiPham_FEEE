'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ORDER_STATUS_LABEL } from '@b2b/shared';
import type { Rfq } from '@/lib/types';
import { formatDate, formatVnd } from '@/lib/format';
import { Card, CardTitle } from '@/components/ui/Card';
import { QuoteStatusBadge, RfqStatusBadge } from './StatusBadges';

/** RFQ detail with linked quotes (open quotes carry an accept token) and orders created from it. */
export function RfqDetailView({ rfq, orderHref }: Readonly<{ rfq: Rfq; orderHref?: (code: string) => string | undefined }>) {
  const t = useTranslations('rfq');
  const to = useTranslations('order');
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-ink sm:text-2xl">{t('title', { code: rfq.code })}</h1>
            <p className="mt-1 text-sm text-muted">
              {to('createdAt')}: {formatDate(rfq.createdAt, true)}
            </p>
          </div>
          <RfqStatusBadge status={rfq.status} />
        </div>
        <p className="mt-4 text-sm text-muted">
          {rfq.fullName} · {rfq.phone}
          {rfq.email && ` · ${rfq.email}`}
          {rfq.companyName && ` · ${rfq.companyName}`}
        </p>
        {rfq.note && <p className="mt-2 whitespace-pre-line rounded-xl bg-brand-50/60 p-3 text-sm">{rfq.note}</p>}
      </Card>

      <Card>
        <CardTitle>{t('quotes')}</CardTitle>
        {rfq.quotes.length === 0 ? (
          <p className="text-sm text-muted">{t('noQuotes')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {rfq.quotes.map((q) => (
              <li key={q.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{q.code}</p>
                  <p className="text-xs text-muted">{t('validUntil', { date: formatDate(q.validUntil) })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-brand-700">{formatVnd(q.total)}</span>
                  <QuoteStatusBadge status={q.status} />
                  {q.token && (
                    <Link href={`/bao-gia/${q.token}`} className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700">
                      {t('viewQuote')}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {rfq.orders.length > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="mb-2 text-sm font-semibold">{t('orders')}</h3>
            <ul className="space-y-1 text-sm">
              {rfq.orders.map((o) => {
                const href = orderHref?.(o.code);
                return (
                  <li key={o.code}>
                    {href ? (
                      <Link href={href} className="font-medium text-brand-700 hover:underline">
                        {o.code}
                      </Link>
                    ) : (
                      <span className="font-medium">{o.code}</span>
                    )}{' '}
                    – {ORDER_STATUS_LABEL[o.status]}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>{t('items')}</CardTitle>
        <ul className="divide-y divide-line text-sm">
          {rfq.items.map((i) => (
            <li key={i.sku + i.variantName} className="flex justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{i.productName}</p>
                <p className="text-xs text-muted">
                  {i.variantName} · {i.sku}
                </p>
                {i.note && <p className="mt-1 text-xs italic text-muted">{i.note}</p>}
              </div>
              <span className="shrink-0 font-medium">× {i.qty}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
