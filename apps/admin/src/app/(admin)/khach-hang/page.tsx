'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, Search, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Badge, Button, Card, DataTable, EmptyState, Input, PageHeader, Pagination, Select, Toolbar } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { Customer, Paginated } from '@/lib/types';
import { CustomerDialog } from './_customer-dialog';

function AccountStatus({ customer }: Readonly<{ customer: Customer }>) {
  if (!customer.isActive) return <Badge tone="red">Đã khoá</Badge>;
  if (customer.hasAccount) return <Badge tone="blue">Có</Badge>;
  return <span className="text-xs text-muted">—</span>;
}

export default function CustomersPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [hasAccount, setHasAccount] = useState('');
  const [page, setPage] = useState(1);
  const [create, setCreate] = useState(false);
  const dq = useDebounced(q);
  const params = { q: dq || undefined, type: type || undefined, hasAccount: hasAccount || undefined, page, pageSize: 20 };
  const { data, isLoading } = useQuery({ queryKey: ['customers', params], queryFn: () => api<Paginated<Customer>>('/admin/customers', { query: params }), placeholderData: keepPreviousData });
  const set = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setPage(1);
  };

  return (
    <RequirePerm perm={Permission.CustomerRead}>
      <PageHeader
        title="Khách hàng"
        description="Khách lẻ, khách sỉ, đại lý, spa/salon và lead từ yêu cầu báo giá"
        actions={
          can(Permission.CustomerWrite) && (
            <Button onClick={() => setCreate(true)}>
              <Plus className="h-4 w-4" /> Thêm khách hàng
            </Button>
          )
        }
      />
      <Card>
        <Toolbar>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
            <Input className="pl-9" placeholder="Tên, SĐT, email, doanh nghiệp" aria-label="Tìm khách" value={q} onChange={(e) => set(setQ)(e.target.value)} />
          </div>
          <Select aria-label="Phân loại" className="w-40" value={type} onChange={(e) => set(setType)(e.target.value)}>
            <option value="">Mọi phân loại</option>
            <option value="CUSTOMER">Khách hàng</option>
            <option value="LEAD">Lead</option>
          </Select>
          <Select aria-label="Tài khoản" className="w-44" value={hasAccount} onChange={(e) => set(setHasAccount)(e.target.value)}>
            <option value="">Có/không tài khoản</option>
            <option value="true">Có tài khoản web</option>
            <option value="false">Chưa có tài khoản</option>
          </Select>
        </Toolbar>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(c) => c.id}
          onRowClick={(c) => router.push(`/khach-hang/${c.id}`)}
          empty={<EmptyState icon={<Users className="h-5 w-5" />} title="Không có khách hàng phù hợp" />}
          columns={[
            {
              key: 'name',
              header: 'Khách hàng',
              render: (c) => (
                <div className="max-w-64">
                  <p className="truncate font-medium">{c.companyName || c.fullName}</p>
                  <p className="truncate text-xs text-muted">{c.companyName ? c.fullName : c.email ?? ''}</p>
                </div>
              ),
            },
            { key: 'phone', header: 'Liên hệ', render: (c) => <span className="text-xs">{[c.phone, c.companyName ? c.email : null].filter(Boolean).join(' · ')}</span> },
            { key: 'prov', header: 'Tỉnh/TP', render: (c) => c.province ?? '—' },
            { key: 'type', header: 'Loại', render: (c) => (c.type === 'CUSTOMER' ? <Badge tone="green">Khách hàng</Badge> : <Badge tone="yellow">Lead</Badge>) },
            {
              key: 'acc',
              header: 'Tài khoản',
              render: (c) => <AccountStatus customer={c} />,
            },
            { key: 'cnt', header: 'Đơn / RFQ', render: (c) => `${c._count?.orders ?? 0} / ${c._count?.rfqs ?? 0}`, className: 'tabular-nums' },
            {
              key: 'tags',
              header: 'Nhãn',
              render: (c) => (
                <div className="flex max-w-48 flex-wrap gap-1">
                  {c.tags.slice(0, 3).map((t) => (
                    <Badge key={t} tone="pink">
                      {t}
                    </Badge>
                  ))}
                </div>
              ),
            },
            { key: 'created', header: 'Ngày tạo', render: (c) => <span className="text-xs text-muted">{formatDate(c.createdAt)}</span> },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      {create && <CustomerDialog onClose={() => setCreate(false)} onSaved={(c) => router.push(`/khach-hang/${c.id}`)} />}
    </RequirePerm>
  );
}
