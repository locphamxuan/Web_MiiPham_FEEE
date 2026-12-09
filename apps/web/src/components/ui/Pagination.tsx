import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/format';

/** Server-rendered pagination that preserves current search params. */
export async function Pagination({ page, totalPages, basePath, params }: { page: number; totalPages: number; basePath: string; params?: Record<string, string | undefined> }) {
  if (totalPages <= 1) return null;
  const t = await getTranslations('common');
  const href = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v) qs.set(k, v);
    if (p > 1) qs.set('page', String(p));
    else qs.delete('page');
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const pages = pageWindow(page, totalPages);
  const itemCls = 'grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-brand-400';
  return (
    <nav aria-label={t('pagination')} className="mt-10 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cn(itemCls, 'hover:bg-brand-50')} aria-label={t('prev')}>
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(itemCls, 'text-muted/40')} aria-hidden>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="px-2 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-label={t('page', { page: p })}
            aria-current={p === page ? 'page' : undefined}
            className={cn(itemCls, p === page ? 'bg-brand-600 font-semibold text-white' : 'hover:bg-brand-50')}
          >
            {p}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={href(page + 1)} className={cn(itemCls, 'hover:bg-brand-50')} aria-label={t('next')}>
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(itemCls, 'text-muted/40')} aria-hidden>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

function pageWindow(page: number, total: number): (number | '…')[] {
  const set = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push('…');
    out.push(p);
  });
  return out;
}
