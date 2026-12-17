'use client';
import { useQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Badge, Button, Card, CardBody, CardHeader, DataTable, DescriptionList, LoadingBlock, PageHeader, StatusBadge } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber, formatVnd } from '@/lib/format';
import type { CustomerDetail } from '@/lib/types';
import { CustomerDialog } from '../_customer-dialog';

function lastLoginLabel(c: CustomerDetail) {
  if (c.lastLoginAt) return formatDate(c.lastLoginAt, true);
  return c.hasAccount ? 'Chưa đăng nhập' : 'Không có tài khoản';
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const [edit, setEdit] = useState(false);
  const { data: c, isLoading, error } = useQuery({ queryKey: ['customer', id], queryFn: () => api<CustomerDetail>(`/admin/customers/${id}`) });

  if (isLoading) return <LoadingBlock />;
  if (error || !c) return <Alert tone="error">{errorMessage(error)}</Alert>;
  const address = [c.address, c.ward, c.district, c.province].filter(Boolean).join(', ');
  const sourceNote = c.source ? ` · Nguồn: ${c.source}` : '';

  return (
    <RequirePerm perm={Permission.CustomerRead}>
      <PageHeader
        back="/khach-hang"
        title={c.companyName || c.fullName}
        badge={
          <>
            {c.type === 'CUSTOMER' ? <Badge tone="green">Khách hàng</Badge> : <Badge tone="yellow">Lead</Badge>}
            {!c.isActive && <Badge tone="red">Đã khoá</Badge>}
          </>
        }
        description={`Tạo ngày ${formatDate(c.createdAt)}${sourceNote}`}
        actions={
          can(Permission.CustomerWrite) && (
            <Button variant="outline" onClick={() => setEdit(true)}>
              <Pencil className="h-4 w-4" /> Sửa thông tin
            </Button>
          )
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Số đơn (không tính huỷ)', formatNumber(c.stats.orderCount)],
          ['Tổng giá trị đơn', formatVnd(c.stats.totalValue)],
          ['Yêu cầu báo giá', formatNumber(c.rfqs.length)],
          ['Đăng nhập gần nhất', lastLoginLabel(c)],
        ].map(([k, v]) => (
          <Card key={k} className="p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Thông tin doanh nghiệp" />
            <CardBody>
              <DescriptionList
                items={[
                  ['Người liên hệ', c.fullName],
                  ['Điện thoại', c.phone],
                  ['Email', c.email && <span>{c.email}{c.emailVerifiedAt && <Badge tone="green" className="ml-1">Đã xác minh</Badge>}</span>],
                  ['Doanh nghiệp', c.companyName],
                  ['Mã số thuế', c.taxCode],
                  ['Địa chỉ', address || null],
                  ['Tài khoản web', c.hasAccount ? 'Có' : 'Chưa có'],
                  [
                    'Nhãn',
                    c.tags.length ? (
                      <div className="flex flex-wrap gap-1">
                        {c.tags.map((t) => (
                          <Badge key={t} tone="pink">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    ) : null,
                  ],
                ]}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Ghi chú nội bộ" />
            <CardBody>
              <p className="text-sm whitespace-pre-line">{c.internalNote || <span className="text-muted">Chưa có ghi chú.</span>}</p>
            </CardBody>
          </Card>
        </div>
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader title="Đơn hàng" description="50 đơn gần nhất" />
            <DataTable
              rows={c.orders}
              rowKey={(o) => o.id}
              empty={<p className="px-5 py-6 text-sm text-muted">Chưa có đơn hàng.</p>}
              columns={[
                { key: 'c', header: 'Mã đơn', render: (o) => <Link href={`/don-hang/${o.id}`} className="font-medium text-brand-700 hover:underline">{o.code}</Link> },
                { key: 'd', header: 'Ngày', render: (o) => formatDate(o.createdAt) },
                { key: 't', header: 'Tổng', render: (o) => formatVnd(o.total), className: 'tabular-nums' },
                { key: 's', header: 'Trạng thái', render: (o) => <StatusBadge kind="order" status={o.status} /> },
                { key: 'p', header: 'Thanh toán', render: (o) => <StatusBadge kind="payment" status={o.paymentStatus} /> },
              ]}
            />
          </Card>
          <Card>
            <CardHeader title="Yêu cầu báo giá" />
            <DataTable
              rows={c.rfqs}
              rowKey={(r) => r.id}
              empty={<p className="px-5 py-6 text-sm text-muted">Chưa có yêu cầu báo giá.</p>}
              columns={[
                { key: 'c', header: 'Mã', render: (r) => <Link href={`/bao-gia/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.code}</Link> },
                { key: 'd', header: 'Ngày gửi', render: (r) => formatDate(r.createdAt) },
                { key: 's', header: 'Trạng thái', render: (r) => <StatusBadge kind="rfq" status={r.status} /> },
              ]}
            />
          </Card>
        </div>
      </div>
      {edit && <CustomerDialog editing={c} onClose={() => setEdit(false)} />}
    </RequirePerm>
  );
}
