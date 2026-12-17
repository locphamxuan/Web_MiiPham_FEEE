import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';

export const metadata: Metadata = { title: 'Thanh toán', robots: { index: false } };

export default async function CheckoutPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [sp, t] = await Promise.all([searchParams, getTranslations('checkout')]);
  return (
    <div className="container-page pt-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
      <CheckoutForm initialMode={sp.mode === 'rfq' ? 'rfq' : 'order'} />
    </div>
  );
}
