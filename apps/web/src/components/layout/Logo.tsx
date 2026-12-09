import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Sparkles } from 'lucide-react';

export async function Logo() {
  const t = await getTranslations('common');
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400" aria-label={t('home')}>
      <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-sm">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-bold tracking-tight text-brand-800">{t('brand')}</span>
        <span className="hidden text-[11px] text-muted sm:block">{t('tagline')}</span>
      </span>
    </Link>
  );
}
