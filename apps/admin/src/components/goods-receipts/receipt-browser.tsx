'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { MessageSquareText, PackageOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { GOODS_RECEIPT_STATUS_LABEL, GoodsReceiptStatus } from '@b2b/shared';
import { Card, type Column, DataTable, EmptyState, Input, Pagination, StatusBadge, Tabs, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, formatNumber, formatVnd } from '@/lib/format';
import { RECEIPTS_KEY, RECEIPTS_REFRESH_MS, useReceiptSummary } from '@/lib/goods-receipts';
import { useDebounced } from '@/lib/hooks';
import type { GoodsReceiptListItem, Paginated } from '@/lib/types';

type Filter = GoodsReceiptStatus | '';

/** Tabs + search + table of receipts. The API limits importers to their own; `review` adds the declarant column. */
export function ReceiptBrowser({ basePath, review, initialStatus = '' }: Readonly<{ basePath: string; review?: boolean; initialStatus?: Filter }>) {
  const router = useRouter();
  const [status, setStatus] = useState<Filter>(initialStatus);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const counts = useReceiptSummary().data?.counts;
  const params = { status, q: dq, page, pageSize: 20 };
  const { data, isLoading } = useQuery({
    queryKey: [...RECEIPTS_KEY, 'list', params],
    queryFn: () => api<Paginated<GoodsReceiptListItem>>('/admin/goods-receipts', { query: params }),
    placeholderData: keepPreviousData,
    refetchInterval: RECEIPTS_REFRESH_MS,
  });

  const declarant: Column<GoodsReceiptListItem> = { key: 'by', header: 'Người khai báo', render: (r) => r.createdBy.fullName };
  const columns: Column<GoodsReceiptListItem>[] = [
    {
      key: 'code',
      header: 'Mã phiếu',
      render: (r) => (
        <div>
          <Link href={`${basePath}/${r.id}`} className="font-medium text-brand-700 hover:underline">
            {r.code}
          </Link>
          {r.referenceNo && <span className="block text-[11px] text-muted">CT: {r.referenceNo}</span>}
        </div>
      ),
    },
    ...(review ? [declarant] : []),
    { key: 'sup', header: 'Nhà cung cấp', render: (r) => <span className="block max-w-52 truncate">{r.supplier?.name ?? '—'}</span> },
    { key: 'date', header: 'Ngày hàng về', render: (r) => formatDate(r.arrivalDate) },
    { key: 'lots', header: 'Số lô', render: (r) => r._count.items, className: 'text-right tabular-nums', headerClassName: 'text-right' },
    { key: 'qty', header: 'Số lượng', render: (r) => formatNumber(r.totalQty), className: 'text-right tabular-nums', headerClassName: 'text-right' },
    { key: 'cost', header: 'Giá trị', render: (r) => <span className="font-medium">{formatVnd(r.totalCost)}</span>, className: 'text-right tabular-nums', headerClassName: 'text-right' },
    { key: 'st', header: 'Trạng thái', render: (r) => <StatusBadge kind="receipt" status={r.status} /> },
    {
      key: 'msg',
      header: 'Phản hồi',
      render: (r) =>
        r._count.messages > 0 ? (
          <span className="inline-flex items-center gap-1 text-xs text-muted tabular-nums">
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden /> {r._count.messages}
          </span>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <Card>
      <div className="border-b border-line px-5 pt-3 pb-2">
        <Tabs<Filter>
          value={status}
          onChange={(s) => {
            setStatus(s);
            setPage(1);
          }}
          items={[{ value: '', label: 'Tất cả' }, ...Object.values(GoodsReceiptStatus).map((s) => ({ value: s, label: GOODS_RECEIPT_STATUS_LABEL[s], count: counts?.[s] }))]}
        />
      </div>
      <Toolbar>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
          <Input
            className="pl-9"
            placeholder="Mã phiếu, số lô, SKU, nhà cung cấp"
            aria-label="Tìm phiếu nhập"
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
        rowKey={(r) => r.id}
        onRowClick={(r) => router.push(`${basePath}/${r.id}`)}
        empty={<EmptyState icon={<PackageOpen />} title={review ? 'Không có lô hàng nào ở trạng thái này' : 'Chưa có phiếu nhập nào'} />}
        columns={columns}
      />
      {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
    </Card>
  );
}
