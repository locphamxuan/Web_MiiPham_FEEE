'use client';
import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Button, Card, Input, LoadingBlock, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { Role } from '@/lib/types';

const PERM_LABEL: Record<string, string> = {
  'dashboard.view': 'Xem bảng điều khiển',
  'catalog.read': 'Xem sản phẩm',
  'catalog.write': 'Thêm/sửa sản phẩm',
  'catalog.publish': 'Công khai/ẩn sản phẩm',
  'pricing.write': 'Sửa giá bán',
  'cost.view': 'Xem giá vốn',
  'supplier.read': 'Xem nhà cung cấp',
  'supplier.write': 'Sửa nhà cung cấp',
  'inventory.read': 'Xem tồn kho',
  'inventory.write': 'Nhập/điều chỉnh kho',
  'receipt.read': 'Xem phiếu nhập hàng (của mình)',
  'receipt.write': 'Khai báo lô nhập hàng',
  'receipt.approve': 'Duyệt & phản hồi lô nhập (cần kèm xem giá vốn)',
  'customer.read': 'Xem khách hàng',
  'customer.write': 'Sửa khách hàng',
  'rfq.read': 'Xem yêu cầu báo giá',
  'rfq.write': 'Lập & gửi báo giá',
  'order.read': 'Xem đơn hàng',
  'order.write': 'Xác nhận/sửa đơn',
  'order.fulfill': 'Xử lý giao hàng',
  'payment.write': 'Ghi nhận thanh toán',
  'cms.write': 'Quản lý nội dung web',
  'media.write': 'Tải/xoá ảnh',
  'marketing.read': 'Xem marketing',
  'marketing.write': 'Tạo nội dung marketing',
  'marketing.approve': 'Duyệt & đăng nội dung',
  'social.connect': 'Kết nối kênh MXH',
  'ads.manage': 'Quản lý quảng cáo',
  'ads.approve': 'Duyệt & chạy quảng cáo',
  'report.view': 'Xem báo cáo',
  'report.export': 'Xuất dữ liệu',
  'staff.manage': 'Quản lý nhân viên & vai trò',
  'audit.view': 'Xem nhật ký',
  'settings.write': 'Sửa cài đặt',
};

const GROUPS: [string, string[]][] = [
  ['Tổng quan & báo cáo', ['dashboard.', 'report.']],
  ['Sản phẩm & kho', ['catalog.', 'pricing.', 'cost.', 'supplier.', 'inventory.', 'receipt.', 'media.']],
  ['Bán hàng', ['customer.', 'rfq.', 'order.', 'payment.']],
  ['Marketing & nội dung', ['marketing.', 'social.', 'ads.', 'cms.']],
  ['Hệ thống', ['staff.', 'audit.', 'settings.']],
];

export default function RolesPage() {
  const { data, isLoading } = useQuery({ queryKey: ['roles'], queryFn: () => api<{ roles: Role[]; allPermissions: string[] }>('/admin/roles') });
  const [draft, setDraft] = useState<Record<string, { name: string; permissions: Set<string> }>>({});
  useEffect(() => {
    if (data) setDraft(Object.fromEntries(data.roles.map((r) => [r.id, { name: r.name, permissions: new Set(r.permissions) }])));
  }, [data]);
  const save = useMut(
    (r: Role) => {
      const d = draft[r.id]!;
      const isOwner = r.code === 'OWNER';
      return api(`/admin/roles/${r.id}`, { method: 'PATCH', body: { name: d.name.trim(), ...(isOwner ? {} : { permissions: [...d.permissions] }) } });
    },
    { success: (_, r) => `Đã lưu vai trò ${draft[r.id]?.name ?? r.name}`, invalidate: [['roles'], ['staff'], ['auth', 'me']] },
  );

  if (isLoading || !data) return <LoadingBlock />;
  const roles = data.roles;
  const dirty = (r: Role) => {
    const d = draft[r.id];
    if (!d) return false;
    return d.name !== r.name || d.permissions.size !== r.permissions.length || r.permissions.some((p) => !d.permissions.has(p));
  };
  const toggle = (roleId: string, perm: string) =>
    setDraft((s) => {
      const cur = s[roleId]!;
      const next = new Set(cur.permissions);
      if (next.has(perm)) next.delete(perm);
      else next.add(perm);
      return { ...s, [roleId]: { ...cur, permissions: next } };
    });
  const grouped = GROUPS.map(([label, prefixes]) => [label, data.allPermissions.filter((p) => prefixes.some((x) => p.startsWith(x)))] as const);
  const known = new Set(grouped.flatMap(([, ps]) => ps));
  const other = data.allPermissions.filter((p) => !known.has(p));
  if (other.length) grouped.push(['Khác', other]);

  return (
    <RequirePerm perm={Permission.StaffManage}>
      <PageHeader title="Vai trò & phân quyền" description="Thay đổi quyền có hiệu lực ngay với mọi nhân viên thuộc vai trò, và được ghi nhật ký" />
      <Alert tone="info" className="mb-4">
        Vai trò <strong>Chủ doanh nghiệp</strong> luôn có toàn quyền và không thể thu hẹp. Lưu ý: giá vốn và nhà cung cấp là dữ liệu nhạy cảm.
      </Alert>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b border-line">
              <th className="px-5 py-3 text-left text-[11px] font-semibold text-muted uppercase">Quyền</th>
              {roles.map((r) => (
                <th key={r.id} className="w-44 px-3 py-3 text-center align-bottom">
                  <Input
                    aria-label={`Tên vai trò ${r.code}`}
                    className="h-8 text-center text-xs font-semibold"
                    value={draft[r.id]?.name ?? r.name}
                    onChange={(e) => setDraft((s) => ({ ...s, [r.id]: { ...s[r.id]!, name: e.target.value } }))}
                  />
                  <p className="mt-1 text-[10px] font-normal text-muted">
                    {r.code} · {r._count?.staff ?? 0} nhân viên
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grouped.map(([label, perms]) => (
              <GroupRows key={label} label={label} perms={perms} roles={roles} draft={draft} toggle={toggle} />
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line bg-surface/60">
              <td className="px-5 py-3 text-xs text-muted">Lưu từng vai trò sau khi chỉnh</td>
              {roles.map((r) => (
                <td key={r.id} className="px-3 py-3 text-center">
                  <Button size="sm" disabled={!dirty(r) || (draft[r.id]?.name.trim().length ?? 0) < 2} loading={save.isPending && save.variables?.id === r.id} onClick={() => save.mutate(r)}>
                    Lưu
                  </Button>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </Card>
    </RequirePerm>
  );
}

function GroupRows({
  label,
  perms,
  roles,
  draft,
  toggle,
}: Readonly<{
  label: string;
  perms: readonly string[];
  roles: Role[];
  draft: Record<string, { name: string; permissions: Set<string> }>;
  toggle: (roleId: string, perm: string) => void;
}>) {
  return (
    <>
      <tr className="bg-brand-50/50">
        <td colSpan={roles.length + 1} className="px-5 py-1.5 text-[11px] font-semibold tracking-wide text-brand-800 uppercase">
          {label}
        </td>
      </tr>
      {perms.map((p) => (
        <tr key={p} className="border-b border-line/60 hover:bg-brand-50/30">
          <td className="px-5 py-2">
            <p>{PERM_LABEL[p] ?? p}</p>
            <p className="text-[11px] text-muted">{p}</p>
          </td>
          {roles.map((r) => {
            const owner = r.code === 'OWNER';
            const checked = owner || !!draft[r.id]?.permissions.has(p);
            return (
              <td key={r.id} className="px-3 py-2 text-center">
                {owner ? (
                  <Lock className="mx-auto h-3.5 w-3.5 text-muted" aria-label="Luôn có quyền" />
                ) : (
                  <input
                    type="checkbox"
                    aria-label={`${r.name}: ${PERM_LABEL[p] ?? p}`}
                    className={cn('h-4 w-4 cursor-pointer accent-brand-600')}
                    checked={checked}
                    onChange={() => toggle(r.id, p)}
                  />
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
