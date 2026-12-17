'use client';

import { useTranslations } from 'next-intl';
import { PAYMENT_METHOD_LABEL } from '@b2b/shared';
import type { Order } from '@/lib/types';
import { joinAddress } from '@/lib/site';
import { formatDate, formatVnd } from '@/lib/format';
import { Card, CardTitle } from '@/components/ui/Card';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadges';
import { StatusTimeline } from './StatusTimeline';
import { BankTransferInfo } from './BankTransferInfo';

export function OrderDetailView({ order }: Readonly<{ order: Order }>) {
  const t = useTranslations('order');
  const ts = useTranslations('success');
  const shippingPending = order.status === 'PENDING_CONFIRMATION';
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-ink sm:text-2xl">{t('title', { code: order.code })}</h1>
            <p className="mt-1 text-sm text-muted">
              {t('createdAt')}: {formatDate(order.createdAt, true)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>
        <div className="mt-6">
          <h2 className="sr-only">{t('timeline')}</h2>
          <StatusTimeline order={order} cancelledLabel={t('cancelled')} />
        </div>
      </Card>

      {order.payment && (
        <Card>
          <CardTitle>{t('payNow')}</CardTitle>
          <BankTransferInfo bank={order.payment} amount={order.payment.amount} memo={order.payment.memo} qrUrl={order.payment.qrUrl} />
        </Card>
      )}
      {!order.payment && order.paymentMethod === 'BANK_TRANSFER' && shippingPending && <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">{ts('bankPending')}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardTitle>{t('items')}</CardTitle>
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="px-2 py-2 font-medium">
                    {t('items')}
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    {t('qty')}
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    {t('unitPrice')}
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">
                    {t('lineTotal')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.sku + i.variantName} className="border-b border-line last:border-0">
                    <td className="px-2 py-3">
                      <p className="font-medium text-ink">{i.productName}</p>
                      <p className="text-xs text-muted">
                        {i.variantName} · {i.sku}
                      </p>
                    </td>
                    <td className="px-2 py-3 text-right">{i.qty}</td>
                    <td className="px-2 py-3 text-right">{formatVnd(i.unitPrice)}</td>
                    <td className="px-2 py-3 text-right font-medium">{formatVnd(i.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="ml-auto mt-4 max-w-xs space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{t('subtotal')}</dt>
              <dd>{formatVnd(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{t('shippingFee')}</dt>
              <dd>{shippingPending ? <span className="text-amber-700">{t('shippingPending')}</span> : formatVnd(order.shippingFee)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">{t('discount')}</dt>
                <dd>-{formatVnd(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-base">
              <dt className="font-semibold">{t('total')}</dt>
              <dd className="font-bold text-brand-700">{formatVnd(order.total)}</dd>
            </div>
            {order.paidAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>{t('paid')}</dt>
                <dd>{formatVnd(order.paidAmount)}</dd>
              </div>
            )}
          </dl>
        </Card>
        <Card>
          <CardTitle>{t('receiver')}</CardTitle>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-muted">{t('receiver')}</dt>
              <dd className="font-medium">{order.fullName}</dd>
              <dd className="text-muted">{order.phone}</dd>
              {order.email && <dd className="text-muted">{order.email}</dd>}
              {order.companyName && <dd className="text-muted">{order.companyName}{order.taxCode ? ` · MST ${order.taxCode}` : ''}</dd>}
            </div>
            <div>
              <dt className="text-xs text-muted">{t('shipping')}</dt>
              <dd>{joinAddress(order)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t('paymentMethod')}</dt>
              <dd>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</dd>
            </div>
            {order.carrier && (
              <div>
                <dt className="text-xs text-muted">{t('carrier')}</dt>
                <dd>
                  {order.carrier}
                  {order.trackingCode && ` · ${t('tracking')}: ${order.trackingCode}`}
                </dd>
              </div>
            )}
            {order.note && (
              <div>
                <dt className="text-xs text-muted">{t('note')}</dt>
                <dd className="whitespace-pre-line">{order.note}</dd>
              </div>
            )}
          </dl>
        </Card>
      </div>
    </div>
  );
}
