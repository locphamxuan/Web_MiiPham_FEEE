import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { XqMark } from '@/components/brand/XqMark';

export async function Logo() {
  const t = await getTranslations('common');
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600" aria-label={t('home')}>
      <XqMark className="size-9 text-brand-700" />
      <span className="leading-tight">
        <span className="block text-[17px] font-bold tracking-tight text-ink" translate="no">
          {t('brand')}
        </span>
        <span className="hidden text-[11px] text-muted sm:block">{t('tagline')}</span>
      </span>
    </Link>
  );
}
