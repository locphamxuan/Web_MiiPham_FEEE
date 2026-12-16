'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ClipboardList, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Permission, RFQ_STATUS_LABEL, RfqStatus } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Card, DataTable, EmptyState, Input, PageHeader, Pagination, StatusBadge, Tabs, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { Paginated, RfqListItem } from '@/lib/types';

export default function RfqsPage() {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const params = { status: status || undefined, q: dq || undefined, page, pageSize: 20 };
  const { data, isLoading } = useQuery({ queryKey: ['rfqs', params], queryFn: () => api<Paginated<RfqListItem>>('/admin/rfqs', { query: params }), placeholderData: keepPreviousData });

  return (
    <RequirePerm perm={Permission.RfqRead}>
      <PageHeader title="Yêu cầu báo giá" description="Khách gửi danh sách sản phẩm cần báo giá sỉ – lập báo giá, gửi link và chuyển thành đơn" />
      <Card>
        <div className="border-b border-line px-5 pt-3 pb-2">
          <Tabs
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            items={[{ value: '', label: 'Tất cả' }, ...Object.values(RfqStatus).map((s) => ({ value: s, label: RFQ_STATUS_LABEL[s] }))]}
          />
        </div>
        <Toolbar>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
            <Input
              className="pl-9"
              placeholder="Mã yêu cầu, SĐT, tên, doanh nghiệp"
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
          rowKey={(r) => r.id}
          onRowClick={(r) => router.push(`/bao-gia/${r.id}`)}
          empty={<EmptyState icon={<ClipboardList className="h-5 w-5" />} title="Không có yêu cầu phù hợp" />}
          columns={[
            {
              key: 'code',
              header: 'Mã',
              cell: (r) => (
                <Link href={`/bao-gia/${r.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-brand-700 hover:underline">
                  {r.code}
                </Link>
              ),
            },
            { key: 'd', header: 'Ngày gửi', cell: (r) => <span className="text-xs">{formatDate(r.createdAt, true)}</span> },
            {
              key: 'c',
              header: 'Khách hàng',
              cell: (r) => (
                <div className="max-w-60">
                  <p className="truncate">{r.companyName || r.fullName}</p>
                  <p className="truncate text-xs text-muted">
                    {r.companyName ? `${r.fullName} · ` : ''}
                    {r.phone}
                  </p>
                </div>
              ),
            },
            { key: 'n', header: 'Số SP', cell: (r) => r._count?.items ?? '—', className: 'tabular-nums' },
            { key: 'a', header: 'Phụ trách', cell: (r) => r.assignedTo?.fullName ?? <span className="text-muted">Chưa giao</span> },
            { key: 's', header: 'Trạng thái', cell: (r) => <StatusBadge kind="rfq" status={r.status} /> },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
    </RequirePerm>
  );
}
