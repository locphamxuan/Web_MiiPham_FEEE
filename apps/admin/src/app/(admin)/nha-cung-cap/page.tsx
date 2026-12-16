'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search, Trash2, Truck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Input, PageHeader, Pagination, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useDebounced, useMut } from '@/lib/hooks';
import type { Paginated, Supplier } from '@/lib/types';
import { SupplierDialog } from './_supplier-dialog';

export default function SuppliersPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ editing?: Supplier } | null>(null);
  const [del, setDel] = useState<Supplier | null>(null);
  const dq = useDebounced(q);
  const params = { q: dq || undefined, page, pageSize: 20 };
  const { data, isLoading } = useQuery({ queryKey: ['suppliers', params], queryFn: () => api<Paginated<Supplier>>('/admin/suppliers', { query: params }), placeholderData: keepPreviousData });
  const remove = useMut((id: string) => api(`/admin/suppliers/${id}`, { method: 'DELETE' }), { success: 'Đã xoá nhà cung cấp', invalidate: [['suppliers']], onSuccess: () => setDel(null) });
  const canWrite = can(Permission.SupplierWrite);
  const canDetail = can(Permission.CostView);

  return (
    <RequirePerm perm={Permission.SupplierRead}>
      <PageHeader
        title="Nhà cung cấp"
        description="Dữ liệu nội bộ: nguồn hàng, giá nhập, thời gian giao"
        actions={
          canWrite && (
            <Button onClick={() => setDialog({})}>
              <Plus className="h-4 w-4" /> Thêm nhà cung cấp
            </Button>
          )
        }
      />
      <Card>
        <Toolbar>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
            <Input
              className="pl-9"
              placeholder="Tìm mã, tên NCC"
              aria-label="Tìm"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </Toolbar>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(s) => s.id}
          onRowClick={canDetail ? (s) => router.push(`/nha-cung-cap/${s.id}`) : undefined}
          empty={<EmptyState icon={<Truck className="h-5 w-5" />} title="Chưa có nhà cung cấp" />}
          columns={[
            { key: 'code', header: 'Mã', cell: (s) => <span className="font-medium">{s.code}</span> },
            { key: 'name', header: 'Tên', cell: (s) => s.name },
            { key: 'contact', header: 'Liên hệ', cell: (s) => <span className="text-xs">{[s.contactName, s.phone, s.email].filter(Boolean).join(' · ') || '—'}</span> },
            { key: 'items', header: 'Mặt hàng', cell: (s) => s._count?.supplyItems ?? 0, className: 'tabular-nums' },
            { key: 'active', header: 'Trạng thái', cell: (s) => (s.isActive ? <Badge tone="green">Đang hợp tác</Badge> : <Badge>Ngừng</Badge>) },
            {
              key: 'a',
              header: '',
              className: 'text-right',
              cell: (s) =>
                canWrite && (
                  <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                    <Button size="icon" variant="ghost" aria-label={`Sửa ${s.name}`} onClick={() => setDialog({ editing: s })}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={`Xoá ${s.name}`} onClick={() => setDel(s)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      {!canDetail && <p className="mt-2 text-xs text-muted">Cần quyền xem giá vốn để mở chi tiết mặt hàng & giá nhập.</p>}
      {dialog && <SupplierDialog editing={dialog.editing} onClose={() => setDialog(null)} />}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title={`Xoá nhà cung cấp "${del?.name ?? ''}"?`}
        message="Nhà cung cấp sẽ được xoá mềm và ngừng hợp tác."
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
