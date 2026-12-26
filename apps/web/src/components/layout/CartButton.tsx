'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCart } from '@/providers/CartProvider';

export function CartButton() {
  const t = useTranslations('header');
  const { count, ready } = useCart();
  return (
    <Link
      href="/gio-hang"
      className="relative grid size-11 place-items-center rounded-full text-ink hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-400"
      aria-label={t('cartCount', { count: ready ? count : 0 })}
    >
      <ShoppingBag className="size-5" aria-hidden />
      {ready && count > 0 && (
        <span key={count} className="absolute right-0.5 top-0.5 grid min-w-5 animate-bump place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-semibold leading-5 text-white ring-2 ring-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
