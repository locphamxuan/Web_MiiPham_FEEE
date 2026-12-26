'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Img } from '@/components/ui/Img';
import { cn } from '@/lib/format';

export function ProductGallery({ images, name }: Readonly<{ images: { url: string; alt: string }[]; name: string }>) {
  const t = useTranslations('product');
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-[1.5rem] border border-line bg-brand-50">
        {current ? (
          <Img key={current.url} src={current.url} alt={current.alt || name} fill preload sizes="(min-width: 1024px) 560px, 100vw" className="animate-unveil object-cover transition-transform duration-700 ease-soft hover:scale-105" />
        ) : (
          <div className="grid size-full place-items-center text-brand-300">
            <ImageOff className="size-10" aria-hidden />
            <span className="sr-only">{t('noImage')}</span>
          </div>
        )}
      </div>
      {images.length > 1 && (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <li key={img.url + i} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={t('image', { index: i + 1 })}
                aria-current={i === active}
                className={cn(
                  'relative block size-20 overflow-hidden rounded-xl border-2 bg-brand-50 transition-[opacity,border-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400',
                  i === active ? 'border-brand-500' : 'border-transparent opacity-70 hover:opacity-100',
                )}
              >
                <Img src={img.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
