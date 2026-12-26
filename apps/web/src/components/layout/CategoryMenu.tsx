'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CategoryNode } from '@/lib/types';
import { cn } from '@/lib/format';

/** Desktop mega-menu of the category tree (hover or click/keyboard). */
export function CategoryMenu({ categories }: Readonly<{ categories: CategoryNode[] }>) {
  const t = useTranslations('header');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="category-menu"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <LayoutGrid className="size-4" aria-hidden />
        {t('categories')}
        <ChevronDown className={cn('size-4 transition-transform duration-300', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div id="category-menu" className="absolute left-0 top-full z-50 origin-top-left animate-pop pt-2">
          <div className="grid w-[min(56rem,calc(100vw-3rem))] grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border border-line bg-white p-6 shadow-xl shadow-brand-900/5 lg:grid-cols-3">
            {categories.map((c) => (
              <div key={c.slug}>
                <Link href={`/danh-muc/${c.slug}`} onClick={() => setOpen(false)} className="text-sm font-semibold text-ink hover:text-brand-700">
                  {c.name}
                </Link>
                {c.children.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {c.children.map((s) => (
                      <li key={s.slug}>
                        <Link href={`/danh-muc/${s.slug}`} onClick={() => setOpen(false)} className="text-sm text-muted hover:text-brand-700">
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
