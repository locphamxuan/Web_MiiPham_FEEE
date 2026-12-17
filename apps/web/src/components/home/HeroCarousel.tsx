'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Banner } from '@/lib/types';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/format';

const bannerKey = (b: Banner) => `${b.imageUrl}|${b.title}`;

export function HeroCarousel({ banners, ctaLabel }: Readonly<{ banners: Banner[]; ctaLabel: string }>) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count, paused]);

  if (!count) return null;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Banner"
      className="relative overflow-hidden rounded-[1.75rem] bg-brand-100"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative aspect-[4/3] sm:aspect-[16/7] lg:aspect-[16/6]">
        {banners.map((b, i) => (
          <section
            key={bannerKey(b)}
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
            aria-hidden={i !== index}
            className={cn('absolute inset-0 transition-opacity duration-700', i === index ? 'opacity-100' : 'pointer-events-none opacity-0')}
          >
            <Img src={b.imageUrl} alt="" fill priority={i === 0} sizes="(min-width: 1280px) 1240px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-900/70 via-brand-900/30 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="max-w-xl px-6 sm:px-12">
                <h2 className="text-2xl font-bold leading-tight text-white drop-shadow-sm sm:text-4xl lg:text-5xl">{b.title}</h2>
                {b.subtitle && <p className="mt-3 text-sm text-white/90 sm:text-lg">{b.subtitle}</p>}
                {b.linkUrl && (
                  <Link
                    href={b.linkUrl}
                    tabIndex={i === index ? 0 : -1}
                    className="mt-6 inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {ctaLabel}
                  </Link>
                )}
              </div>
            </div>
          </section>
        ))}
      </div>
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Banner trước" className="absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-brand-800 shadow hover:bg-white sm:grid">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Banner sau" className="absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-brand-800 shadow hover:bg-white sm:grid">
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((b, i) => (
              <button
                key={bannerKey(b)}
                type="button"
                onClick={() => go(i)}
                aria-label={`Banner ${i + 1}`}
                aria-current={i === index}
                className={cn('h-2 rounded-full transition-all', i === index ? 'w-7 bg-white' : 'w-2 bg-white/60 hover:bg-white/80')}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
