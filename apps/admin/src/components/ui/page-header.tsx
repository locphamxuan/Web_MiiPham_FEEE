import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

export function PageHeader({
  title,
  description,
  actions,
  back,
  badge,
}: Readonly<{
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: string;
  badge?: React.ReactNode;
}>) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link href={back} className="mb-1 inline-flex items-center gap-0.5 text-xs font-medium text-muted hover:text-brand-600 print:hidden">
            <ChevronLeft className="h-3.5 w-3.5" /> Quay lại
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </div>
  );
}
