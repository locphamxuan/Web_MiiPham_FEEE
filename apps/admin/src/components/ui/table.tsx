'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, formatNumber } from '@/lib/format';
import { EmptyState, Skeleton } from './empty-state';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export function DataTable<T>({
  columns,
  rows,
  loading,
  rowKey,
  onRowClick,
  empty,
  rowClassName,
  className,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  loading?: boolean;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  empty?: React.ReactNode;
  rowClassName?: (row: T) => string | undefined;
  className?: string;
}) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full min-w-max border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-surface/80 text-left">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn('px-3 py-2.5 text-[11px] font-semibold tracking-wide text-muted uppercase first:pl-5 last:pr-5', c.headerClassName)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && !rows?.length
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-line/70">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-3 first:pl-5 last:pr-5">
                      <Skeleton className="h-4 w-full max-w-40" />
                    </td>
                  ))}
                </tr>
              ))
            : rows?.map((r) => (
                <tr
                  key={rowKey(r)}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={cn('border-b border-line/70 transition-colors last:border-0 hover:bg-brand-50/40', onRowClick && 'cursor-pointer', rowClassName?.(r))}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cn('px-3 py-2.5 align-middle first:pl-5 last:pr-5', c.className)}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && rows && rows.length === 0 && (empty ?? <EmptyState />)}
    </div>
  );
}

export function Pagination({ page, totalPages, total, onChange, className }: { page: number; totalPages: number; total?: number; onChange: (p: number) => void; className?: string }) {
  if (totalPages <= 1 && !total) return null;
  return (
    <div className={cn('flex items-center justify-between gap-3 border-t border-line px-5 py-2.5 text-xs text-muted', className)}>
      <span>{total != null ? `${formatNumber(total)} bản ghi` : ''}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => onChange(page - 1)} className="rounded-md p-1.5 hover:bg-brand-50 disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 tabular-nums">
          Trang {page}/{Math.max(1, totalPages)}
        </span>
        <button type="button" aria-label="Trang sau" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className="rounded-md p-1.5 hover:bg-brand-50 disabled:opacity-40">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/** Filter bar shown above a table inside a card. */
export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap items-center gap-2 border-b border-line px-5 py-3', className)}>{children}</div>;
}
