'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Package, Plus, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Permission, PRODUCT_STATUS_LABEL } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, Input, LinkButton, PageHeader, Pagination, Select, StatusBadge, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { flattenTree, indentLabel, useBrands, useCategories } from '@/lib/catalog';
import { formatDate, formatNumber, formatVnd } from '@/lib/format';
import { useDebounced, useMut } from '@/lib/hooks';
import type { Paginated, ProductListItem } from '@/lib/types';

export default function ProductsPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [page, setPage] = useState(1);
  const [del, setDel] = useState<ProductListItem | null>(null);
  const dq = useDebounced(q);
  const categories = useCategories();
  const brands = useBrands();
  const flat = useMemo(() => flattenTree(categories.data ?? []), [categories.data]);

  const params = { q: dq || undefined, status: status || undefined, categoryId: categoryId || undefined, brandId: brandId || undefined, page, pageSize: 20 };
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['products', params],
    queryFn: () => api<Paginated<ProductListItem>>('/admin/products', { query: params }),
    placeholderData: keepPreviousData,
  });
  const remove = useMut((id: string) => api(`/admin/products/${id}`, { method: 'DELETE' }), { success: 'Đã xoá sản phẩm', invalidate: [['products']], onSuccess: () => setDel(null) });
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <RequirePerm perm={Permission.CatalogRead}>
      <PageHeader
        title="Sản phẩm"
        description="Danh mục sản phẩm, biến thể và giá sỉ"
        actions={
          can(Permission.CatalogWrite, Permission.PricingWrite) && (
            <LinkButton href="/san-pham/moi">
              <Plus className="h-4 w-4" /> Thêm sản phẩm
            </LinkButton>
          )
        }
      />
      <Card>
        <Toolbar>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
            <Input className="pl-9" placeholder="Tìm tên, SKU..." value={q} aria-label="Tìm sản phẩm" onChange={(e) => reset(() => setQ(e.target.value))} />
          </div>
          <Select aria-label="Trạng thái" className="w-40" value={status} onChange={(e) => reset(() => setStatus(e.target.value))}>
            <option value="">Mọi trạng thái</option>
            {Object.entries(PRODUCT_STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select aria-label="Danh mục" className="w-48" value={categoryId} onChange={(e) => reset(() => setCategoryId(e.target.value))}>
            <option value="">Mọi danh mục</option>
            {flat.map((c) => (
              <option key={c.id} value={c.id}>
                {indentLabel(c)}
              </option>
            ))}
          </Select>
          <Select aria-label="Thương hiệu" className="w-44" value={brandId} onChange={(e) => reset(() => setBrandId(e.target.value))}>
            <option value="">Mọi thương hiệu</option>
            {brands.data?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          {isFetching && !isLoading && <span className="text-xs text-muted">Đang tải…</span>}
        </Toolbar>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(r) => r.id}
          onRowClick={(r) => router.push(`/san-pham/${r.id}`)}
          empty={<EmptyState icon={<Package className="h-5 w-5" />} title="Không có sản phẩm phù hợp" />}
          columns={[
            {
              key: 'name',
              header: 'Sản phẩm',
              cell: (r) => (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                    {r.images[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.images[0].url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link href={`/san-pham/${r.id}`} onClick={(e) => e.stopPropagation()} className="block max-w-72 truncate font-medium hover:text-brand-700">
                      {r.name}
                    </Link>
                    <span className="block max-w-72 truncate text-xs text-muted">{r.variants.map((v) => v.sku).join(', ')}</span>
                  </div>
                </div>
              ),
            },
            { key: 'cat', header: 'Danh mục', cell: (r) => r.category?.name ?? '—' },
            { key: 'brand', header: 'Thương hiệu', cell: (r) => r.brand?.name ?? '—' },
            { key: 'price', header: 'Giá từ', cell: (r) => (r.priceFrom == null ? <span className="text-muted">Liên hệ</span> : formatVnd(r.priceFrom)), className: 'tabular-nums' },
            {
              key: 'stock',
              header: 'Có sẵn',
              cell: (r) => formatNumber(r.variants.reduce((s, v) => s + Math.max(0, v.stockOnHand - v.stockReserved), 0)),
              className: 'tabular-nums',
            },
            { key: 'status', header: 'Trạng thái', cell: (r) => <StatusBadge kind="product" status={r.status} /> },
            { key: 'updated', header: 'Cập nhật', cell: (r) => <span className="text-xs text-muted">{formatDate(r.updatedAt)}</span> },
            {
              key: 'a',
              header: '',
              className: 'text-right',
              cell: (r) =>
                can(Permission.CatalogWrite) && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Xoá ${r.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDel(r);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title="Xoá sản phẩm?"
        message={
          <>
            <strong>{del?.name}</strong> sẽ bị ẩn khỏi cửa hàng (xoá mềm). Đơn hàng cũ vẫn giữ nguyên.
          </>
        }
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
