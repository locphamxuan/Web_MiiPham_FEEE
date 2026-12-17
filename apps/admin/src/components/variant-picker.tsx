'use client';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { api } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import type { Paginated, StockRow } from '@/lib/types';
import { Dialog, EmptyState, Input, LoadingBlock } from './ui';

export interface PickedVariant {
  id: string;
  sku: string;
  name: string;
  productName: string;
}

/** Searches active variants (by SKU or product name) – uses the inventory list endpoint. */
export function VariantPicker({ open, onClose, onPick, exclude = [] }: Readonly<{ open: boolean; onClose: () => void; onPick: (v: PickedVariant) => void; exclude?: string[] }>) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { data, isLoading } = useQuery({
    queryKey: ['variant-search', dq],
    queryFn: () => api<Paginated<StockRow>>('/admin/inventory', { query: { q: dq || undefined, pageSize: 30 } }),
    enabled: open,
  });
  const rows = data?.items.filter((r) => !exclude.includes(r.id)) ?? [];
  let content: ReactNode;
  if (isLoading) content = <LoadingBlock />;
  else if (rows.length) {
    content = (
      <ul className="divide-y divide-line rounded-lg border border-line">
        {rows.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-brand-50/60"
              onClick={() => {
                onPick({ id: r.id, sku: r.sku, name: r.name, productName: r.product.name });
                onClose();
              }}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{r.product.name}</span>
                <span className="block text-xs text-muted">
                  {r.sku} · {r.name}
                </span>
              </span>
              <span className="shrink-0 text-xs text-muted">Có sẵn {r.available}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  } else content = <EmptyState title="Không tìm thấy biến thể" />;
  return (
    <Dialog open={open} onClose={onClose} title="Chọn sản phẩm / biến thể" size="lg">
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
        <Input className="pl-9" placeholder="Tìm theo SKU hoặc tên sản phẩm" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {content}
    </Dialog>
  );
}
