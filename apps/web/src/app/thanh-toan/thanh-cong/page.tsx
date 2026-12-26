import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import type { Order, StoreSettings } from '@/lib/types';
import { LinkButton } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { BankTransferInfo } from '@/components/order/BankTransferInfo';
import { formatVnd } from '@/lib/format';

export const metadata: Metadata = { title: 'Đặt hàng thành công', robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

export default async function SuccessPage({ searchParams }: Readonly<{ searchParams: Promise<SP> }>) {
  const sp = await searchParams;
  const type = str(sp.type) === 'rfq' ? 'rfq' : 'order';
  const code = str(sp.code).slice(0, 40);
  const token = str(sp.t).slice(0, 100);
  const [t, order, settings] = await Promise.all([
    getTranslations('success'),
    type === 'order' && code && token ? serverApi<Order>(`/store/orders/${encodeURIComponent(code)}`, { query: { t: token }, revalidate: 0 }) : Promise.resolve(null),
    serverApi<StoreSettings>('/store/settings', { revalidate: 300 }),
  ]);
  const isBank = type === 'order' && (order?.paymentMethod ?? str(sp.pm)) === 'BANK_TRANSFER';
  const detailHref = type === 'order' ? `/don-hang/${encodeURIComponent(code)}?t=${encodeURIComponent(token)}` : `/yeu-cau-bao-gia/${encodeURIComponent(code)}?t=${encodeURIComponent(token)}`;
  // The API exposes bank details only once an order is confirmed (order.payment); settings.bank is used if it is ever made public.
  const bank = order?.payment ?? settings?.bank ?? null;

  return (
    <div className="container-page max-w-3xl pt-10">
      <Card className="text-center">
        <CheckCircle2 className="mx-auto size-14 animate-bump rounded-full text-emerald-500" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-ink">{type === 'order' ? t('orderTitle') : t('rfqTitle')}</h1>
        <p className="mt-2 text-muted">{type === 'order' ? t('orderDesc') : t('rfqDesc')}</p>
        <p className="mx-auto mt-3 inline-block rounded-2xl bg-brand-50 px-6 py-3 text-2xl font-bold tracking-wider text-brand-700">{code || '—'}</p>
        <p className="mx-auto mt-4 max-w-lg text-sm text-muted">{type === 'order' ? t('orderNext') : t('rfqNext')}</p>
        {type === 'order' && <p className="mt-1 text-xs text-muted">{t('keepLink')}</p>}
        {order && (
          <p className="mt-4 text-sm">
            <span className="text-muted">{t('amount')}: </span>
            <span className="font-semibold text-ink">{formatVnd(order.subtotal)}</span>
            <span className="text-muted"> (+ phí vận chuyển)</span>
          </p>
        )}
      </Card>

      {isBank && (
        <Card className="mt-6">
          <CardTitle>{t('bankTitle')}</CardTitle>
          {bank ? (
            <>
              <BankTransferInfo bank={bank} amount={order?.payment?.amount ?? null} memo={code} qrUrl={order?.payment?.qrUrl} />
              {!order?.payment && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{t('shippingPending')}</p>}
            </>
          ) : (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">{t('bankPending')}</p>
          )}
        </Card>
      )}

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        {code && token && <LinkButton href={detailHref}>{type === 'order' ? t('viewOrder') : t('viewRfq')}</LinkButton>}
        <LinkButton href="/san-pham" variant="outline">
          {t('continue')}
        </LinkButton>
      </div>
      {type === 'order' && (
        <p className="mt-4 text-center text-sm">
          <Link href="/tra-cuu-don-hang" className="text-brand-700 hover:underline">
            Tra cứu đơn hàng
          </Link>
        </p>
      )}
    </div>
  );
}
