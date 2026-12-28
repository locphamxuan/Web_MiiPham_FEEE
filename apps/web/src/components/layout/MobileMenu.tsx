'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CategoryNode } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';
import { cn } from '@/lib/format';

export function MobileMenu({ categories, phones }: Readonly<{ categories: CategoryNode[]; phones: { label: string; href: string }[] }>) {
  const t = useTranslations('header');
  const tc = useTranslations('common');
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const link = 'block rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400';
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid size-11 place-items-center rounded-full text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400 md:hidden"
        aria-label={t('openMenu')}
        aria-expanded={open}
      >
        <Menu className="size-5" aria-hidden />
      </button>
      {/* Portal: the header's backdrop-filter would otherwise trap this fixed layer inside the header box. */}
      {open && createPortal(
        <dialog open className="fixed inset-0 z-50 m-0 size-full max-h-none max-w-none border-0 bg-transparent p-0 md:hidden" aria-modal="true" aria-label={t('categories')}>
          <button type="button" tabIndex={-1} aria-label={tc('close')} className="absolute inset-0 animate-fade cursor-default bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[85%] animate-drawer max-w-sm flex-col overflow-y-auto overscroll-contain bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="font-semibold text-brand-800">{t('categories')}</span>
              <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400" aria-label={t('closeMenu')}>
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              <Link href="/san-pham" className={link}>
                {t('allProducts')}
              </Link>
              {categories.map((c) => (
                <div key={c.slug}>
                  <div className="flex items-center">
                    <Link href={`/danh-muc/${c.slug}`} className={cn(link, 'flex-1')}>
                      {c.name}
                    </Link>
                    {c.children.length > 0 && (
                      <button
                        type="button"
                        className="grid size-10 place-items-center rounded-full hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400"
                        aria-expanded={expanded === c.slug}
                        aria-label={c.name}
                        onClick={() => setExpanded((e) => (e === c.slug ? null : c.slug))}
                      >
                        <ChevronDown className={cn('size-4 transition', expanded === c.slug && 'rotate-180')} aria-hidden />
                      </button>
                    )}
                  </div>
                  {expanded === c.slug && (
                    <div className="ml-3 border-l border-brand-100 pl-2">
                      {c.children.map((s) => (
                        <Link key={s.slug} href={`/danh-muc/${s.slug}`} className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-brand-50 hover:text-brand-700">
                          {s.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <hr className="my-3 border-line" />
              <Link href="/tin-tuc" className={link}>
                {t('news')}
              </Link>
              <Link href="/tra-cuu-don-hang" className={link}>
                {t('orderLookup')}
              </Link>
              {user ? (
                <>
                  <Link href="/tai-khoan" className={link}>
                    {t('account')}
                  </Link>
                  <Link href="/tai-khoan/don-hang" className={link}>
                    {t('myOrders')}
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/dang-nhap" className={link}>
                    {t('login')}
                  </Link>
                  <Link href="/dang-ky" className={link}>
                    {t('register')}
                  </Link>
                </>
              )}
            </nav>
            {phones.length > 0 && (
              <div className="space-y-2 p-3">
                {phones.map((p) => (
                  <a key={p.href} href={p.href} className="flex items-center justify-center gap-2 rounded-full bg-brand-50 py-3 text-sm font-medium tabular-nums text-brand-700">
                    <Phone className="size-4" aria-hidden /> {t('hotline')} {p.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
