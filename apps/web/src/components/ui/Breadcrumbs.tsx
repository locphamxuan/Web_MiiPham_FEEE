import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: Readonly<{ items: Crumb[] }>) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((c, i) => (
          <li key={`${c.label}|${c.href ?? ''}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 text-brand-300" aria-hidden />}
            {c.href ? (
              <Link href={c.href} className="rounded hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-400">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
