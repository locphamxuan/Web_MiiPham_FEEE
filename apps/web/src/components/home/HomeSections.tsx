import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { BadgeCheck, Check, Layers, MessageCircle, ShoppingBag } from 'lucide-react';
import { Aurora, Reveal, XqMark } from '@b2b/ui';
import { getZalo } from '@/lib/store-settings';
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
      <Aurora />
      <div className="pointer-events-none absolute -bottom-28 -right-24 -z-10 animate-float">
        <XqMark className="size-[24rem] -rotate-8 text-brand-700 opacity-30 sm:size-[30rem]" />
      </div>
      <div className="max-w-2xl">
        <Eyebrow onDark className="animate-rise">
          {t('heroEyebrow')}
        </Eyebrow>
        <p className="mt-4 animate-rise text-3xl [animation-delay:120ms] font-bold leading-tight sm:text-5xl">{tc('tagline')}</p>
        <p className="mt-4 max-w-xl animate-rise text-brand-100 [animation-delay:240ms] sm:text-lg">{t('heroDesc')}</p>
        <div className="mt-8 flex animate-rise flex-wrap gap-3 [animation-delay:360ms]">
          <LinkButton href="/san-pham" size="lg" variant="light" className="sheen">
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

/** Four selling points right under the hero. */
export async function ValueStrip() {
  const t = await getTranslations('home');
  const values = [
    { icon: ShoppingBag, title: t('valueRetailTitle'), desc: t('valueRetailDesc') },
    { icon: Layers, title: t('valueTierTitle'), desc: t('valueTierDesc') },
    { icon: MessageCircle, title: t('valueZaloTitle'), desc: t('valueZaloDesc') },
    { icon: BadgeCheck, title: t('valueGenuineTitle'), desc: t('valueGenuineDesc') },
  ];
  return (
    <section aria-labelledby="values" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
      <h2 id="values" className="sr-only">
        {t('whyUs')}
      </h2>
      {values.map(({ icon: Icon, title, desc }, i) => (
        <Reveal key={title} delay={i * 90} className="group flex flex-col gap-3 bg-white p-4 sm:flex-row sm:p-6">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition-[rotate,scale,background-color,color] duration-300 ease-spring group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-brand-700 group-hover:text-white"
            aria-hidden
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{desc}</p>
          </div>
        </Reveal>
      ))}
    </section>
  );
}

/** Main product groups with shortcuts to their sub-categories. */
export function CategoryCards({ categories }: Readonly<{ categories: CategoryNode[] }>) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c, i) => (
        <Reveal as="li" key={c.slug} delay={(i % 3) * 90}>
          <article className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-[translate,box-shadow] duration-300 ease-soft hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/[0.07]">
            <Link href={`/danh-muc/${c.slug}`} className="block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400">
              <div className="relative aspect-[16/9] overflow-hidden bg-brand-100">
                {c.imageUrl && <Img src={c.imageUrl} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />}
              </div>
              <h3 className="px-5 pt-5 text-lg font-semibold text-ink group-hover:text-brand-700">{c.name}</h3>
            </Link>
            <div className="flex flex-1 flex-col px-5 pb-5">
              {c.description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.description}</p>}
              {c.children.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {c.children.slice(0, 5).map((s) => (
                    <li key={s.slug}>
                      <Link href={`/danh-muc/${s.slug}`} className="block rounded-full border border-line px-3 py-1.5 text-xs text-ink transition-colors hover:border-brand-300 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-400">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        </Reveal>
      ))}
    </ul>
  );
}

/** Call to action for large orders: browse products or talk to sales on Zalo. */
export async function QuoteCta() {
  const [t, zalo] = await Promise.all([getTranslations('home'), getZalo()]);
  const points = [t('ctaPointTier'), t('ctaPointFast'), t('ctaPointInvoice')];
  return (
    <Reveal as="section" className="relative isolate overflow-hidden rounded-[1.75rem] bg-brand-900 px-6 py-12 text-white sm:px-12 sm:py-14">
      <Aurora />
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
          <LinkButton href="/san-pham" size="lg" variant="light" className="sheen">
            {t('ctaButton')}
          </LinkButton>
          <a href={zalo.url} target="_blank" rel="noopener noreferrer" className={buttonClass('onDark', 'lg')}>
            <ZaloIcon className="size-6 rounded-md" />
            {t('ctaZalo')}
          </a>
        </div>
      </div>
    </Reveal>
  );
}
