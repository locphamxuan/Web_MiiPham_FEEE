'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { Banner } from '@/lib/types';
import { Img } from '@/components/ui/Img';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { cn } from '@/lib/format';

const bannerKey = (b: Banner) => `${b.imageUrl}|${b.title}`;
const control =
  'grid size-10 place-items-center rounded-full bg-white/85 text-brand-800 shadow-sm backdrop-blur transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

export function HeroCarousel({ banners, ctaLabel }: Readonly<{ banners: Banner[]; ctaLabel: string }>) {
  const t = useTranslations('home');
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false);
  const count = banners.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStopped(true);
  }, []);

  useEffect(() => {
    if (count < 2 || hovered || stopped) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count, hovered, stopped]);

  if (!count) return null;
  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('carousel')}
      className="relative overflow-hidden rounded-[1.75rem] bg-brand-100"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="relative aspect-[4/5] sm:aspect-[16/7] lg:aspect-[16/6]" aria-live={stopped ? 'polite' : 'off'}>
        {banners.map((b, i) => (
          <div
            key={bannerKey(b)}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
            aria-hidden={i !== index}
            className={cn('absolute inset-0 transition-opacity duration-700', i === index ? 'opacity-100' : 'pointer-events-none opacity-0')}
          >
            <Img src={b.imageUrl} alt="" fill priority={i === 0} sizes="(min-width: 1280px) 1240px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-brand-950/45 sm:bg-transparent sm:bg-gradient-to-r sm:from-brand-950/75 sm:via-brand-950/35 sm:to-transparent" />
            <div className="absolute inset-0 flex items-end pb-16 sm:items-center sm:pb-0">
              <div className="max-w-xl px-6 sm:px-12">
                <Eyebrow onDark className="hidden sm:inline-flex">
                  {t('heroEyebrow')}
                </Eyebrow>
                <h2 className="text-2xl sm:mt-3 font-bold leading-tight text-white sm:text-4xl lg:text-5xl">{b.title}</h2>
                {b.subtitle && <p className="mt-3 line-clamp-3 text-sm text-white/90 sm:text-lg">{b.subtitle}</p>}
                {b.linkUrl && (
                  <Link
                    href={b.linkUrl}
                    tabIndex={i === index ? 0 : -1}
                    className="group/cta mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-brand-800 shadow-sm transition-colors hover:bg-gold-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {ctaLabel}
                    <ChevronRight className="size-4 transition-transform group-hover/cta:translate-x-0.5" aria-hidden />
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label={t('bannerPrev')} className={cn(control, 'absolute left-3 top-1/2 hidden -translate-y-1/2 sm:grid')}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label={t('bannerNext')} className={cn(control, 'absolute right-3 top-1/2 hidden -translate-y-1/2 sm:grid')}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
            <button type="button" onClick={() => setStopped((s) => !s)} aria-label={stopped ? t('bannerPlay') : t('bannerPause')} className={cn(control, 'size-8')}>
              {stopped ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            </button>
            <div className="flex gap-2">
              {banners.map((b, i) => (
                <button
                  key={bannerKey(b)}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={t('bannerGo', { index: i + 1 })}
                  aria-current={i === index}
                  className={cn(
                    'h-2 rounded-full transition-[width,background-color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                    i === index ? 'w-7 bg-white' : 'w-2 bg-white/60 hover:bg-white/80',
                  )}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
