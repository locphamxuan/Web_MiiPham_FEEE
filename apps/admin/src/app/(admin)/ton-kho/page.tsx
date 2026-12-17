'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Boxes, History, Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Badge, Button, Card, Checkbox, DataTable, Dialog, EmptyState, Field, Input, LoadingBlock, PageHeader, Pagination, Select, Textarea, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn, formatDate, formatNumber } from '@/lib/format';
import { useDebounced, useMut } from '@/lib/hooks';
import type { InventoryMovement, Paginated, StockRow } from '@/lib/types';

const MOVE_LABEL: Record<InventoryMovement['type'], string> = { RECEIPT: 'Nhập kho', ADJUSTMENT: 'Điều chỉnh', RESERVE: 'Giữ hàng', RELEASE: 'Nhả giữ', SHIP: 'Xuất giao' };
const MOVE_TONE = { RECEIPT: 'green', ADJUSTMENT: 'yellow', RESERVE: 'blue', RELEASE: 'gray', SHIP: 'purple' } as const;

const adjustSchema = z
  .object({
    type: z.enum(['RECEIPT', 'ADJUSTMENT']),
    qty: z.number({ error: 'Nhập số lượng' }).int('Số nguyên').min(-1_000_000).max(1_000_000),
    reason: z.string().trim().min(3, 'Vui lòng ghi lý do (tối thiểu 3 ký tự)').max(300),
  })
  .refine((v) => v.qty !== 0, { path: ['qty'], message: 'Số lượng phải khác 0' })
  .refine((v) => v.type !== 'RECEIPT' || v.qty > 0, { path: ['qty'], message: 'Số lượng nhập kho phải lớn hơn 0' });
type AdjustValues = z.infer<typeof adjustSchema>;

function stockState(r: StockRow) {
  if (r.available <= 0) return r.allowBackorder ? { label: 'Đặt trước', tone: 'blue' as const } : { label: 'Hết hàng', tone: 'red' as const };
  if (r.available <= r.lowStockThreshold) return { label: 'Sắp hết', tone: 'yellow' as const };
  return { label: 'Còn hàng', tone: 'green' as const };
}

function AdjustDialog({ row, onClose }: Readonly<{ row: StockRow; onClose: () => void }>) {
  const { register, handleSubmit, watch, formState } = useForm<AdjustValues>({ resolver: zodResolver(adjustSchema), defaultValues: { type: 'RECEIPT', qty: Number.NaN, reason: '' } });
  const save = useMut((v: AdjustValues) => api('/admin/inventory/adjust', { method: 'POST', body: { variantId: row.id, ...v } }), {
    success: 'Đã cập nhật tồn kho',
    invalidate: [['inventory'], ['movements', row.id], ['dashboard']],
    onSuccess: onClose,
  });
  const [type, qty] = watch(['type', 'qty']);
  const after = Number.isFinite(qty) ? row.stockOnHand + qty : row.stockOnHand;
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Điều chỉnh tồn kho"
      description={`${row.product.name} · ${row.sku} (${row.name})`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Lưu
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Loại">
          <Select {...register('type')}>
            <option value="RECEIPT">Nhập kho (+)</option>
            <option value="ADJUSTMENT">Điều chỉnh kiểm kê (±)</option>
          </Select>
        </Field>
        <Field label="Số lượng" required error={e.qty?.message} hint={type === 'ADJUSTMENT' ? 'Nhập số âm để giảm tồn (hư hỏng, thất thoát...)' : undefined}>
          <Input type="number" {...register('qty', { valueAsNumber: true })} />
        </Field>
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface p-3 text-center text-xs">
          <div>
            <p className="text-muted">Tồn hiện tại</p>
            <p className="text-base font-semibold tabular-nums">{formatNumber(row.stockOnHand)}</p>
          </div>
          <div>
            <p className="text-muted">Đang giữ</p>
            <p className="text-base font-semibold tabular-nums">{formatNumber(row.stockReserved)}</p>
          </div>
          <div>
            <p className="text-muted">Sau điều chỉnh</p>
            <p className={cn('text-base font-semibold tabular-nums', after < 0 && 'text-red-600')}>{formatNumber(after)}</p>
          </div>
        </div>
        <Field label="Lý do" required error={e.reason?.message}>
          <Textarea rows={2} {...register('reason')} placeholder="VD: Nhập lô hàng PO-1203 / Kiểm kê cuối tháng" />
        </Field>
      </form>
    </Dialog>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : n);

function OnHandDelta({ delta }: Readonly<{ delta: number }>) {
  if (!delta) return '—';
  return <span className={delta > 0 ? 'text-emerald-600' : 'text-red-600'}>{signed(delta)}</span>;
}

function MovementRef({ movement: m }: Readonly<{ movement: InventoryMovement }>) {
  if (m.refType === 'Order' && m.refId) {
    return (
      <Link href={`/don-hang/${m.refId}`} className="text-xs text-brand-700 hover:underline">
        Đơn hàng
      </Link>
    );
  }
  const label = m.refType === 'Manual' ? 'Thủ công' : (m.refType ?? '—');
  return <span className="text-xs text-muted">{label}</span>;
}

function MovementsDialog({ row, onClose }: Readonly<{ row: StockRow; onClose: () => void }>) {
  const { data, isLoading } = useQuery({ queryKey: ['movements', row.id], queryFn: () => api<InventoryMovement[]>(`/admin/inventory/${row.id}/movements`) });
  let content: ReactNode;
  if (isLoading) content = <LoadingBlock />;
  else if (data?.length) {
    content = (
      <div className="-mx-5">
        <DataTable
          rows={data}
          rowKey={(m) => m.id}
          columns={[
            { key: 't', header: 'Thời gian', render: (m) => <span className="text-xs">{formatDate(m.createdAt, true)}</span> },
            { key: 'type', header: 'Loại', render: (m) => <Badge tone={MOVE_TONE[m.type]}>{MOVE_LABEL[m.type]}</Badge> },
            {
              key: 'oh',
              header: 'Tồn',
              className: 'tabular-nums',
              render: (m) => <OnHandDelta delta={m.onHandDelta} />,
            },
            { key: 'rs', header: 'Giữ', className: 'tabular-nums', render: (m) => (m.reservedDelta ? signed(m.reservedDelta) : '—') },
            {
              key: 'ref',
              header: 'Tham chiếu',
              render: (m) => <MovementRef movement={m} />,
            },
            { key: 'reason', header: 'Lý do', render: (m) => <span className="block max-w-60 truncate text-xs" title={m.reason ?? ''}>{m.reason ?? '—'}</span> },
          ]}
        />
      </div>
    );
  } else content = <EmptyState title="Chưa có giao dịch kho" />;

  return (
    <Dialog open onClose={onClose} size="lg" title="Lịch sử xuất nhập" description={`${row.product.name} · ${row.sku} (${row.name}) – 200 giao dịch gần nhất`}>
      {content}
    </Dialog>
  );
}

export default function InventoryPage() {
  const { can } = useAuth();
  const [q, setQ] = useState('');
  const [low, setLow] = useState(false);
  const [page, setPage] = useState(1);
  const [adjust, setAdjust] = useState<StockRow | null>(null);
  const [moves, setMoves] = useState<StockRow | null>(null);
  const dq = useDebounced(q);
  const params = { q: dq || undefined, lowStock: low ? 'true' : undefined, page, pageSize: 50 };
  const { data, isLoading } = useQuery({ queryKey: ['inventory', params], queryFn: () => api<Paginated<StockRow>>('/admin/inventory', { query: params }), placeholderData: keepPreviousData });

  return (
    <RequirePerm perm={Permission.InventoryRead}>
      <PageHeader title="Tồn kho" description="Tồn thực tế, đang giữ cho đơn chưa giao và số lượng có thể bán" />
      <Card>
        <Toolbar>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
            <Input
              className="pl-9"
              placeholder="Tìm SKU, tên sản phẩm"
              aria-label="Tìm"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Checkbox
            label="Chỉ hiện biến thể sắp hết"
            checked={low}
            onChange={(e) => {
              setLow(e.target.checked);
              setPage(1);
            }}
          />
        </Toolbar>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(r) => r.id}
          rowClassName={(r) => (r.available <= r.lowStockThreshold ? 'bg-amber-50/50' : undefined)}
          empty={<EmptyState icon={<Boxes className="h-5 w-5" />} title="Không có biến thể phù hợp" />}
          columns={[
            {
              key: 'p',
              header: 'Sản phẩm',
              render: (r) => (
                <div className="min-w-0">
                  <Link href={`/san-pham/${r.product.id}`} className="block max-w-72 truncate font-medium hover:text-brand-700">
                    {r.product.name}
                  </Link>
                  <span className="text-xs text-muted">
                    {r.sku} · {r.name}
                  </span>
                </div>
              ),
            },
            { key: 'u', header: 'ĐVT', render: (r) => r.unit },
            { key: 'oh', header: 'Tồn thực tế', render: (r) => formatNumber(r.stockOnHand), className: 'text-right tabular-nums', headerClassName: 'text-right' },
            { key: 'rs', header: 'Đang giữ', render: (r) => formatNumber(r.stockReserved), className: 'text-right tabular-nums text-muted', headerClassName: 'text-right' },
            {
              key: 'av',
              header: 'Có thể bán',
              render: (r) => <span className={cn('font-semibold', r.available <= r.lowStockThreshold && 'text-amber-700', r.available <= 0 && 'text-red-600')}>{formatNumber(r.available)}</span>,
              className: 'text-right tabular-nums',
              headerClassName: 'text-right',
            },
            { key: 'th', header: 'Ngưỡng', render: (r) => formatNumber(r.lowStockThreshold), className: 'text-right tabular-nums text-muted', headerClassName: 'text-right' },
            {
              key: 's',
              header: 'Tình trạng',
              render: (r) => {
                const s = stockState(r);
                return <Badge tone={s.tone}>{s.label}</Badge>;
              },
            },
            {
              key: 'a',
              header: '',
              className: 'text-right',
              render: (r) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setMoves(r)}>
                    <History className="h-3.5 w-3.5" /> Lịch sử
                  </Button>
                  {can(Permission.InventoryWrite) && (
                    <Button size="sm" variant="secondary" onClick={() => setAdjust(r)}>
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Điều chỉnh
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      {adjust && <AdjustDialog row={adjust} onClose={() => setAdjust(null)} />}
      {moves && <MovementsDialog row={moves} onClose={() => setMoves(null)} />}
    </RequirePerm>
  );
}
