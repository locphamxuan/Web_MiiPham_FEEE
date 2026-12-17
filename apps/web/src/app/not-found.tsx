import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { LinkButton } from '@/components/ui/Button';

export default async function NotFound() {
  const t = await getTranslations('errors');
  const th = await getTranslations('header');
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="text-7xl font-bold tabular-nums tracking-tight text-brand-200" aria-hidden>
        404
      </p>
      <h1 className="mt-4 text-balance text-3xl font-bold">{t('notFoundTitle')}</h1>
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
