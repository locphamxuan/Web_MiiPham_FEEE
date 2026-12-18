'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

function SearchForm() {
  const t = useTranslations('header');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(pathname === '/san-pham' ? (params.get('q') ?? '') : '');

  return (
    <form
      role="search"
      action="/san-pham"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        router.push(v ? `/san-pham?q=${encodeURIComponent(v)}` : '/san-pham');
      }}
      className="relative w-full max-w-2xl"
    >
      <label htmlFor="site-search" className="sr-only">
        {t('search')}
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('searchPlaceholder')}
        maxLength={100}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="h-11 w-full rounded-full border border-line bg-brand-50/50 pl-4 pr-12 text-sm placeholder:text-muted/80 focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
      />
      <button type="submit" className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400" aria-label={t('search')}>
        <Search className="size-4" aria-hidden />
      </button>
    </form>
  );
}

export function SearchBox() {
  return (
    <Suspense fallback={<div className="h-11 w-full max-w-2xl rounded-full border border-line bg-brand-50/50" />}>
      <SearchForm />
    </Suspense>
  );
}
