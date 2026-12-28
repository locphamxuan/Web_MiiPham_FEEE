'use client';

import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import { formatDate } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { BankTransferInfo } from './BankTransferInfo';

/** Transfer details + "I have transferred" button. `token` proves the visitor owns the order (link or lookup). */
export function OrderPayment({ order, token }: Readonly<{ order: Order; token?: string }>) {
  const t = useTranslations('success');
  const [reportedAt, setReportedAt] = useState(order.transferReportedAt);
  const [busy, setBusy] = useState(false);

  if (order.paymentMethod !== 'BANK_TRANSFER') return null;
  const beforeConfirm = order.status === 'PENDING_CONFIRMATION';
  if (!order.payment) return beforeConfirm ? <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">{t('bankPending')}</p> : null;

  const report = async () => {
    setBusy(true);
    try {
      const updated = await api<Order>(`/store/orders/${encodeURIComponent(order.code)}/transfer-report`, { method: 'POST', query: { t: token } });
      setReportedAt(updated.transferReportedAt);
      toast.success(t('transferReported'));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardTitle>{t('bankTitle')}</CardTitle>
      <BankTransferInfo bank={order.payment} amount={order.payment.amount} memo={order.payment.memo} qrUrl={order.payment.qrUrl} />
      {beforeConfirm && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{t('shippingPending')}</p>}
      {reportedAt && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800" aria-live="polite">
          <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('transferReportedAt', { date: formatDate(reportedAt, true) })}
        </p>
      )}
      {!reportedAt && token && (
        <div className="mt-5 flex flex-col items-center gap-2 border-t border-line pt-5 text-center">
          <Button size="lg" loading={busy} onClick={report}>
            {t('reportTransfer')}
          </Button>
          <p className="text-xs text-muted">{t('reportTransferHint')}</p>
        </div>
      )}
    </Card>
  );
}
