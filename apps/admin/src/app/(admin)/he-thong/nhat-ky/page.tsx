'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ScrollText, X } from 'lucide-react';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Badge, Button, Card, DataTable, Dialog, EmptyState, Input, PageHeader, Pagination, Select, Toolbar, type Tone } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import { useActorName, useStaffList } from '@/lib/staff';
import type { AuditLog, Paginated } from '@/lib/types';

const ENTITY_TYPES: Record<string, string> = {
  Product: 'Sản phẩm',
  ProductVariant: 'Biến thể / giá',
  Category: 'Danh mục',
  Brand: 'Thương hiệu',
  Order: 'Đơn hàng',
  Rfq: 'Yêu cầu báo giá',
  Quote: 'Báo giá',
  Customer: 'Khách hàng',
  Supplier: 'Nhà cung cấp',
  SupplyItem: 'Mặt hàng NCC',
  StaffUser: 'Nhân viên',
  Role: 'Vai trò',
  Setting: 'Cài đặt',
  SocialPost: 'Bài đăng MXH',
  SocialAccount: 'Kênh MXH',
  BrandVoice: 'Brand voice',
  Banner: 'Banner',
  Page: 'Trang',
  Post: 'Bài viết',
  Export: 'Xuất dữ liệu',
};

const ACTION_TONES: ReadonlyArray<readonly [readonly string[], Tone]> = [
  [['delete'], 'red'],
  [['price', 'permission', 'role'], 'orange'],
  [['create'], 'green'],
  [['status'], 'blue'],
];

const actionTone = (a: string): Tone => ACTION_TONES.find(([keys]) => keys.some((k) => a.includes(k)))?.[1] ?? 'gray';

const json = (v: unknown) => (v == null ? '—' : JSON.stringify(v, null, 2));

export default function AuditPage() {
  const staff = useStaffList();
  const actorName = useActorName();
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [actorId, setActorId] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AuditLog | null>(null);
  const dId = useDebounced(entityId.trim());
  const params = { entityType: entityType || undefined, entityId: dId || undefined, actorId: actorId || undefined, page, pageSize: 50 };
  const { data, isLoading } = useQuery({ queryKey: ['audit', params], queryFn: () => api<Paginated<AuditLog>>('/admin/audit-logs', { query: params }), placeholderData: keepPreviousData });
  const set = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setPage(1);
  };

  return (
    <RequirePerm perm={Permission.AuditView}>
      <PageHeader title="Nhật ký hoạt động" description="Thay đổi giá, phân quyền, trạng thái đơn, nội dung marketing và các thao tác quan trọng khác" />
      <Card>
        <Toolbar>
          <Select aria-label="Đối tượng" className="w-48" value={entityType} onChange={(e) => set(setEntityType)(e.target.value)}>
            <option value="">Mọi đối tượng</option>
            {Object.entries(ENTITY_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Input aria-label="ID đối tượng" className="w-64" placeholder="ID đối tượng (chính xác)" value={entityId} onChange={(e) => set(setEntityId)(e.target.value)} />
          {staff.data && (
            <Select aria-label="Người thực hiện" className="w-48" value={actorId} onChange={(e) => set(setActorId)(e.target.value)}>
              <option value="">Mọi người thực hiện</option>
              {staff.data.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </Select>
          )}
          {(entityType || entityId || actorId) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEntityType('');
                setEntityId('');
                setActorId('');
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
          rowKey={(l) => l.id}
          onRowClick={setOpen}
          empty={<EmptyState icon={<ScrollText className="h-5 w-5" />} title="Không có bản ghi" />}
          columns={[
            { key: 't', header: 'Thời gian', render: (l) => <span className="text-xs whitespace-nowrap">{formatDate(l.createdAt, true)}</span> },
            { key: 'a', header: 'Người thực hiện', render: (l) => <span className="text-xs">{actorName(l.actorId, l.actorType)}</span> },
            { key: 'ac', header: 'Hành động', render: (l) => <Badge tone={actionTone(l.action)}>{l.action}</Badge> },
            { key: 'e', header: 'Đối tượng', render: (l) => <span className="text-xs">{ENTITY_TYPES[l.entityType] ?? l.entityType}</span> },
            {
              key: 'id',
              header: 'ID',
              render: (l) =>
                l.entityId ? (
                  <button
                    type="button"
                    className="font-mono text-[11px] text-brand-700 hover:underline"
                    title="Lọc theo đối tượng này"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setEntityType(l.entityType);
                      setEntityId(l.entityId!);
                      setPage(1);
                    }}
                  >
                    {l.entityId}
                  </button>
                ) : (
                  '—'
                ),
            },
            { key: 'ip', header: 'IP', render: (l) => <span className="text-[11px] text-muted">{l.ip ?? '—'}</span> },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      <Dialog open={!!open} onClose={() => setOpen(null)} size="xl" title={open?.action ?? ''} description={open ? `${ENTITY_TYPES[open.entityType] ?? open.entityType} ${open.entityId ?? ''} · ${actorName(open.actorId, open.actorType)} · ${formatDate(open.createdAt, true)}` : undefined}>
        {open && (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-medium text-muted">Trước</p>
              <pre className="max-h-[60vh] overflow-auto rounded-lg bg-surface p-3 text-[11px] whitespace-pre-wrap">{json(open.before)}</pre>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-muted">Sau</p>
              <pre className="max-h-[60vh] overflow-auto rounded-lg bg-surface p-3 text-[11px] whitespace-pre-wrap">{json(open.after)}</pre>
            </div>
            {open.userAgent && <p className="text-[11px] text-muted md:col-span-2">Thiết bị: {open.userAgent}</p>}
          </div>
        )}
      </Dialog>
    </RequirePerm>
  );
}
