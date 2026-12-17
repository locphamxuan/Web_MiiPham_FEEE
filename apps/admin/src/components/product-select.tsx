'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Input, Select } from '@/components/ui';
import { api } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import type { Paginated, ProductListItem } from '@/lib/types';

/** Search box + select of products (optionally only published ones). */
export function ProductSelect({ value, onChange, publishedOnly }: Readonly<{ value: string; onChange: (id: string) => void; publishedOnly?: boolean }>) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { data } = useQuery({
    queryKey: ['products', 'picker', dq, publishedOnly],
    queryFn: () => api<Paginated<ProductListItem>>('/admin/products', { query: { q: dq || undefined, status: publishedOnly ? 'PUBLISHED' : undefined, pageSize: 50 } }),
  });
  return (
    <div className="space-y-1.5">
      <Input placeholder="Tìm sản phẩm..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm sản phẩm" />
      <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Sản phẩm">
        <option value="">— Chọn sản phẩm —</option>
        {data?.items.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
