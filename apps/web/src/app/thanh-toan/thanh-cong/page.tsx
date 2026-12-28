import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { getZalo } from '@/lib/store-settings';
import type { Order } from '@/lib/types';
import { LinkButton } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { ZaloHandoff } from '@/components/checkout/ZaloHandoff';
import { OrderPayment } from '@/components/order/OrderPayment';
import { formatVnd } from '@/lib/format';

export const metadata: Metadata = { title: 'Đặt hàng thành công', robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

/** Shown after an order is placed: what to pay now and what happens next. */
async function OrderPlaced({ code, token }: Readonly<{ code: string; token: string }>) {
  const [t, order] = await Promise.all([
    getTranslations('success'),
    code && token ? serverApi<Order>(`/store/orders/${encodeURIComponent(code)}`, { query: { t: token }, revalidate: 0 }) : null,
  ]);
  return (
    <>
      <Card className="text-center">
        <Heading title={t('orderTitle')} desc={t('orderDesc')} code={code} next={t('orderNext')} />
        <p className="mt-1 text-xs text-muted">{t('keepLink')}</p>
        {order && (
          <p className="mt-4 text-sm">
            <span className="text-muted">{t('amount')}: </span>
            <span className="font-semibold tabular-nums text-ink">{formatVnd(order.total)}</span>
            <span className="text-muted"> {t('plusShipping')}</span>
          </p>
        )}
      </Card>
      {order && (
        <div className="mt-6">
          <OrderPayment order={order} token={token} />
        </div>
      )}
    </>
  );
}

/** Shown after a wholesale request: continue the conversation on Zalo. */
async function RequestSent({ code }: Readonly<{ code: string }>) {
  const [t, zalo] = await Promise.all([getTranslations('success'), getZalo()]);
  return (
    <>
      <Card className="text-center">
        <Heading title={t('rfqTitle')} desc={t('rfqDesc')} code={code} next={t('rfqNext')} />
      </Card>
      <Card className="mt-6">
        <CardTitle className="text-center">{t('zaloTitle')}</CardTitle>
        <ZaloHandoff code={code} zalo={zalo} />
      </Card>
    </>
  );
}

function Heading({ title, desc, code, next }: Readonly<{ title: string; desc: string; code: string; next: string }>) {
  return (
    <>
      <CheckCircle2 className="mx-auto size-14 animate-bump rounded-full text-emerald-500" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-2 text-muted">{desc}</p>
      <p className="mx-auto mt-3 inline-block rounded-2xl bg-brand-50 px-6 py-3 text-2xl font-bold tracking-wider text-brand-700">{code || '—'}</p>
      <p className="mx-auto mt-4 max-w-lg text-sm text-muted">{next}</p>
    </>
  );
}

export default async function SuccessPage({ searchParams }: Readonly<{ searchParams: Promise<SP> }>) {
  const [sp, t, to] = await Promise.all([searchParams, getTranslations('success'), getTranslations('order')]);
  const isRequest = str(sp.type) === 'rfq';
  const code = str(sp.code).slice(0, 40);
  const token = str(sp.t).slice(0, 100);
  const detailHref = `/${isRequest ? 'yeu-cau-bao-gia' : 'don-hang'}/${encodeURIComponent(code)}?t=${encodeURIComponent(token)}`;

  return (
    <div className="container-page max-w-3xl pt-10">
      {isRequest ? <RequestSent code={code} /> : <OrderPlaced code={code} token={token} />}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        {code && token && <LinkButton href={detailHref}>{isRequest ? t('viewRfq') : t('viewOrder')}</LinkButton>}
        <LinkButton href="/san-pham" variant="outline">
          {t('continue')}
        </LinkButton>
      </div>
      {!isRequest && (
        <p className="mt-4 text-center text-sm">
          <Link href="/tra-cuu-don-hang" className="text-brand-700 hover:underline">
            {to('lookupTitle')}
          </Link>
        </p>
      )}
    </div>
  );
}
