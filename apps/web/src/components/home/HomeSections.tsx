import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { BadgeCheck, Check, FileText, Layers, PackageCheck } from 'lucide-react';
import { XqMark } from '@b2b/ui';
import { CONTACT } from '@/lib/contact';
import type { CategoryNode } from '@/lib/types';
import { ZaloIcon } from '@/components/brand/SocialIcons';
import { LinkButton, buttonClass } from '@/components/ui/Button';
import { Img } from '@/components/ui/Img';
import { Eyebrow } from '@/components/ui/Eyebrow';

/** Hero shown when no banner is published: brand statement with the two main entry points. */
export async function HeroFallback() {
  const [t, tc] = await Promise.all([getTranslations('home'), getTranslations('common')]);
  return (
    <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-brand-900 px-6 py-16 text-white sm:px-14 sm:py-24">
      <XqMark className="pointer-events-none absolute -bottom-28 -right-24 -z-10 size-[24rem] rotate-[-8deg] text-brand-700 opacity-20 sm:size-[30rem]" />
      <div className="max-w-2xl">
        <Eyebrow onDark>{t('heroEyebrow')}</Eyebrow>
        <p className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">{tc('tagline')}</p>
        <p className="mt-4 max-w-xl text-brand-100 sm:text-lg">{t('heroDesc')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <LinkButton href="/san-pham" size="lg" variant="light">
            {t('shopNow')}
          </LinkButton>
          <LinkButton href="/dang-ky" size="lg" variant="onDark">
            {t('registerCta')}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

/** Four selling points of the wholesale channel, right under the hero. */
export async function ValueStrip() {
  const t = await getTranslations('home');
  const values = [
    { icon: PackageCheck, title: t('valueMoqTitle'), desc: t('valueMoqDesc') },
    { icon: Layers, title: t('valueTierTitle'), desc: t('valueTierDesc') },
    { icon: FileText, title: t('valueQuoteTitle'), desc: t('valueQuoteDesc') },
    { icon: BadgeCheck, title: t('valueGenuineTitle'), desc: t('valueGenuineDesc') },
  ];
  return (
    <section aria-labelledby="values" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
      <h2 id="values" className="sr-only">
        {t('whyUs')}
      </h2>
      {values.map(({ icon: Icon, title, desc }) => (
        <div key={title} className="flex flex-col gap-3 bg-white p-4 sm:flex-row sm:p-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100" aria-hidden>
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{desc}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function CategoryCircles({ categories }: Readonly<{ categories: CategoryNode[] }>) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-6">
      {categories.map((c) => (
        <li key={c.slug}>
          <Link href={`/danh-muc/${c.slug}`} className="group block rounded-card text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400">
            <div className="relative mx-auto aspect-square overflow-hidden rounded-full border-4 border-white bg-brand-100 shadow-sm ring-1 ring-line transition-shadow group-hover:shadow-md group-hover:ring-2 group-hover:ring-brand-300">
              {c.imageUrl ? (
                <Img src={c.imageUrl} alt="" fill sizes="160px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
              ) : (
                <span className="grid size-full place-items-center text-2xl font-bold text-brand-400">{c.name.charAt(0)}</span>
              )}
            </div>
            <p className="mt-3 line-clamp-2 text-sm font-medium text-ink group-hover:text-brand-700">{c.name}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Call to action for large orders: request a quote or talk to sales on Zalo. */
export async function QuoteCta() {
  const t = await getTranslations('home');
  const points = [t('ctaPointTier'), t('ctaPointFast'), t('ctaPointInvoice')];
  return (
    <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-brand-900 px-6 py-12 text-white sm:px-12 sm:py-14">
      <XqMark className="pointer-events-none absolute -right-20 -top-44 -z-10 size-96 rotate-[-8deg] text-brand-700 opacity-20" />
      <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-2xl">
          <Eyebrow onDark>{t('ctaEyebrow')}</Eyebrow>
          <h2 className="mt-3 text-2xl font-bold sm:text-3xl">{t('ctaTitle')}</h2>
          <p className="mt-3 text-brand-100">{t('ctaDesc')}</p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-50">
            {points.map((p) => (
              <li key={p} className="inline-flex items-center gap-2">
                <Check className="size-4 text-gold-400" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/san-pham" size="lg" variant="light">
            {t('ctaButton')}
          </LinkButton>
          <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer" className={buttonClass('onDark', 'lg')}>
            <ZaloIcon className="size-6 rounded-md" />
            {t('ctaZalo')}
          </a>
        </div>
      </div>
    </section>
  );
}
