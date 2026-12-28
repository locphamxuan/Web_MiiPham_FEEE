'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ReceiptText, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ORDER_STATUS_LABEL, OrderStatus, PAYMENT_STATUS_LABEL, Permission, PURCHASE_TYPE_LABEL } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, DataTable, EmptyState, Input, PageHeader, Pagination, Select, StatusBadge, Tabs, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { dayEndIso, dayStartIso, formatDate, formatVnd } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { OrderListItem, Paginated } from '@/lib/types';

const SOURCE_LABEL = { DIRECT: 'Đặt trực tiếp', RFQ: 'Từ báo giá', ADMIN: 'Nhân viên tạo' } as const;

export default function OrdersPage() {
  const router = useRouter();
  const [status, setStatus] = useState<string>('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const params = { status: status || undefined, paymentStatus: paymentStatus || undefined, q: dq || undefined, from: dayStartIso(from), to: dayEndIso(to), page, pageSize: 20 };
  const { data, isLoading } = useQuery({ queryKey: ['orders', params], queryFn: () => api<Paginated<OrderListItem>>('/admin/orders', { query: params }), placeholderData: keepPreviousData });
  const set = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };
  const hasFilter = !!(paymentStatus || q || from || to);

  return (
    <RequirePerm perm={Permission.OrderRead}>
      <PageHeader title="Đơn hàng" description="Đơn mua lẻ, mua sỉ từ website, từ báo giá và do nhân viên tạo" />
      <Card>
        <div className="border-b border-line px-5 pt-3 pb-2">
          <Tabs
            value={status}
            onChange={set(setStatus)}
            items={[{ value: '', label: 'Tất cả' }, ...Object.values(OrderStatus).map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] }))]}
          />
        </div>
        <Toolbar>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
            <Input className="pl-9" placeholder="Mã đơn, SĐT, tên, doanh nghiệp" aria-label="Tìm đơn" value={q} onChange={(e) => set(setQ)(e.target.value)} />
          </div>
          <Select aria-label="Thanh toán" className="w-48" value={paymentStatus} onChange={(e) => set(setPaymentStatus)(e.target.value)}>
            <option value="">Mọi trạng thái thanh toán</option>
            {Object.entries(PAYMENT_STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-1.5">
            <Input type="date" aria-label="Từ ngày" className="w-36" value={from} max={to || undefined} onChange={(e) => set(setFrom)(e.target.value)} />
            <span className="text-xs text-muted">→</span>
            <Input type="date" aria-label="Đến ngày" className="w-36" value={to} min={from || undefined} onChange={(e) => set(setTo)(e.target.value)} />
          </div>
          {hasFilter && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ('');
                setPaymentStatus('');
                setFrom('');
                setTo('');
                setPage(1);
              }}
            >
              <X className="h-3.5 w-3.5" /> Xoá lọc
            </Button>
          )}
        </Toolbar>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(o) => o.id}
          onRowClick={(o) => router.push(`/don-hang/${o.id}`)}
          empty={<EmptyState icon={<ReceiptText className="h-5 w-5" />} title="Không có đơn hàng phù hợp" />}
          columns={[
            {
              key: 'code',
              header: 'Mã đơn',
              render: (o) => (
                <div>
                  <Link href={`/don-hang/${o.id}`} className="font-medium text-brand-700 hover:underline">
                    {o.code}
                  </Link>
                  <span className="block text-[11px] text-muted">
                    {PURCHASE_TYPE_LABEL[o.purchaseType]} · {SOURCE_LABEL[o.source]}
                  </span>
                </div>
              ),
            },
            { key: 'date', header: 'Ngày đặt', render: (o) => <span className="text-xs">{formatDate(o.createdAt, true)}</span> },
            {
              key: 'cus',
              header: 'Khách hàng',
              render: (o) => (
                <div className="max-w-56">
                  <p className="truncate">{o.companyName || o.fullName}</p>
                  <p className="truncate text-xs text-muted">
                    {o.companyName ? `${o.fullName} · ` : ''}
                    {o.phone} · {o.province}
                  </p>
                </div>
              ),
            },
            { key: 'lines', header: 'Dòng', render: (o) => o._count?.items ?? '—', className: 'tabular-nums text-muted' },
            { key: 'total', header: 'Tổng tiền', render: (o) => <span className="font-medium">{formatVnd(o.total)}</span>, className: 'text-right tabular-nums', headerClassName: 'text-right' },
            { key: 'status', header: 'Trạng thái', render: (o) => <StatusBadge kind="order" status={o.status} /> },
            {
              key: 'pay',
              header: 'Thanh toán',
              render: (o) => (
                <div>
                  <StatusBadge kind="payment" status={o.paymentStatus} />
                  {o.transferReportedAt && o.paymentStatus !== 'PAID' && <span className="mt-1 block text-[11px] font-medium text-amber-700">Khách báo đã chuyển</span>}
                </div>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
    </RequirePerm>
  );
}
