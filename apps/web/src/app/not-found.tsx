import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SearchX } from 'lucide-react';
import { LinkButton } from '@/components/ui/Button';

export default async function NotFound() {
  const t = await getTranslations('errors');
  const th = await getTranslations('header');
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-500">
        <SearchX className="size-8" aria-hidden />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-brand-500">404</p>
      <h1 className="mt-2 text-3xl font-bold">{t('notFoundTitle')}</h1>
      <p className="mt-3 max-w-md text-muted">{t('notFoundDesc')}</p>
      <div className="mt-8 flex gap-3">
        <LinkButton href="/">{t('backHome')}</LinkButton>
        <LinkButton href="/san-pham" variant="outline">
          {th('allProducts')}
        </LinkButton>
      </div>
      <Link href="/tra-cuu-don-hang" className="mt-6 text-sm text-brand-700 hover:underline">
        {th('orderLookup')}
      </Link>
    </div>
  );
}
