import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CartView } from '@/components/cart/CartView';

export const metadata: Metadata = { title: 'Giỏ hàng', robots: { index: false } };

export default async function CartPage() {
  const t = await getTranslations('cart');
  return (
    <div className="container-page pt-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
      <CartView />
    </div>
  );
}
