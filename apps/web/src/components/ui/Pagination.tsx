import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/format';

/** Server-rendered pagination that preserves current search params. */
export async function Pagination({ page, totalPages, basePath, params }: Readonly<{ page: number; totalPages: number; basePath: string; params?: Record<string, string | undefined> }>) {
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
      {pages.map((item) => {
        if (item.kind === 'gap') {
          return (
            <span key={`gap-${item.after}`} className="px-2 text-muted">
              …
            </span>
          );
        }
        const p = item.page;
        return (
          <Link
            key={p}
            href={href(p)}
            aria-label={t('page', { page: p })}
            aria-current={p === page ? 'page' : undefined}
            className={cn(itemCls, p === page ? 'bg-brand-600 font-semibold text-white' : 'hover:bg-brand-50')}
          >
            {p}
          </Link>
        );
      })}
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

type PageItem = { kind: 'page'; page: number } | { kind: 'gap'; after: number };

function pageWindow(page: number, total: number): PageItem[] {
  const set = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: PageItem[] = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev > 1) out.push({ kind: 'gap', after: prev });
    out.push({ kind: 'page', page: p });
  });
  return out;
}
