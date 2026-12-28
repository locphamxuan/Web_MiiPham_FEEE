import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CheckoutForm, type CheckoutMode } from '@/components/checkout/CheckoutForm';
import { getZalo } from '@/lib/store-settings';

export const metadata: Metadata = { title: 'Thanh toán', robots: { index: false } };

/** `rfq` is the old name of the Zalo request, kept for links customers saved. */
const MODES: Record<string, CheckoutMode> = { wholesale: 'wholesale', zalo: 'zalo', rfq: 'zalo' };

export default async function CheckoutPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [sp, t, zalo] = await Promise.all([searchParams, getTranslations('checkout'), getZalo()]);
  return (
    <div className="container-page pt-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
      <CheckoutForm initialMode={MODES[String(sp.mode)] ?? 'retail'} zalo={zalo} />
    </div>
  );
}
