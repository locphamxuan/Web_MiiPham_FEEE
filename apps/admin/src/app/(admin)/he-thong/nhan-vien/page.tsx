'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, Lock, Pencil, Plus, Unlock, UserCog } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission, RoleCode, staffPasswordSchema } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Badge, Button, Card, ConfirmDialog, DataTable, Dialog, EmptyState, Field, Input, PageHeader, Select } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { nullify } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { useStaffList } from '@/lib/staff';
import type { Role, Staff } from '@/lib/types';

const password = staffPasswordSchema;
const staffSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ'),
  fullName: z.string().trim().min(2, 'Nhập họ tên').max(120),
  phone: z.string().trim().max(20),
  roleId: z.string().min(1, 'Chọn vai trò'),
  password: z.string(),
});
type StaffValues = z.infer<typeof staffSchema>;

function useRoles() {
  return useQuery({ queryKey: ['roles'], queryFn: () => api<{ roles: Role[]; allPermissions: string[] }>('/admin/roles') });
}

function StaffDialog({ editing, onClose }: Readonly<{ editing?: Staff; onClose: () => void }>) {
  const roles = useRoles();
  const { me } = useAuth();
  const schema = editing ? staffSchema : staffSchema.extend({ password });
  const { register, handleSubmit, formState } = useForm<StaffValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: editing?.email ?? '', fullName: editing?.fullName ?? '', phone: editing?.phone ?? '', roleId: editing?.role.id ?? '', password: '' },
  });
  const save = useMut(
    (v: StaffValues) =>
      editing
        ? api(`/admin/staff/${editing.id}`, {
            method: 'PATCH',
            body: { fullName: v.fullName, phone: nullify(v.phone), ...(v.roleId !== editing.role.id ? { roleId: v.roleId } : {}) },
          })
        : api('/admin/staff', { method: 'POST', body: { ...v, phone: nullify(v.phone) } }),
    { success: 'Đã lưu nhân viên', invalidate: [['staff']], onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      title={editing ? `Sửa nhân viên ${editing.fullName}` : 'Thêm nhân viên'}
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
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Email đăng nhập" required error={e.email?.message}>
          <Input type="email" disabled={!!editing} {...register('email')} />
        </Field>
        <Field label="Họ tên" required error={e.fullName?.message}>
          <Input {...register('fullName')} />
        </Field>
        <Field label="Điện thoại" error={e.phone?.message}>
          <Input {...register('phone')} />
        </Field>
        <Field label="Vai trò" required error={e.roleId?.message} hint={editing?.id === me.id ? 'Không thể tự đổi vai trò của mình' : undefined}>
          <Select disabled={editing?.id === me.id} {...register('roleId')}>
            <option value="">— Chọn vai trò —</option>
            {roles.data?.roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </Field>
        {!editing && (
          <Field label="Mật khẩu ban đầu" required className="sm:col-span-2" error={e.password?.message} hint="Gửi riêng cho nhân viên và yêu cầu đổi sau khi đăng nhập">
            <Input type="password" autoComplete="new-password" {...register('password')} />
          </Field>
        )}
      </form>
    </Dialog>
  );
}

function PasswordDialog({ staff, onClose }: Readonly<{ staff: Staff; onClose: () => void }>) {
  const { register, handleSubmit, formState } = useForm<{ password: string }>({ resolver: zodResolver(z.object({ password })), defaultValues: { password: '' } });
  const m = useMut((v: { password: string }) => api(`/admin/staff/${staff.id}/password`, { method: 'POST', body: v }), { success: 'Đã đặt lại mật khẩu', invalidate: [['staff']], onSuccess: onClose });
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={`Đặt lại mật khẩu – ${staff.fullName}`}
      description="Mọi phiên đăng nhập hiện tại của nhân viên sẽ bị đăng xuất."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Đặt lại
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate>
        <Field label="Mật khẩu mới" required error={formState.errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <p className="mt-2 text-xs text-muted">Tối thiểu 10 ký tự, gồm cả chữ và số. Đặt lại mật khẩu cũng mở khoá tài khoản bị tạm khoá do nhập sai.</p>
      </form>
    </Dialog>
  );
}

function StaffStatus({ staff }: Readonly<{ staff: Staff }>) {
  if (!staff.isActive) return <Badge tone="red">Đã khoá</Badge>;
  if (staff.lockedUntil && new Date(staff.lockedUntil) > new Date()) {
    return (
      <span title={`Nhập sai mật khẩu nhiều lần, tự mở lúc ${formatDate(staff.lockedUntil, true)}. Đặt lại mật khẩu để mở ngay.`}>
        <Badge tone="yellow">Tạm khoá đăng nhập</Badge>
      </span>
    );
  }
  return <Badge tone="green">Hoạt động</Badge>;
}

export default function StaffPage() {
  const { me } = useAuth();
  const { data, isLoading } = useStaffList();
  const [dialog, setDialog] = useState<{ editing?: Staff } | null>(null);
  const [pw, setPw] = useState<Staff | null>(null);
  const [lock, setLock] = useState<Staff | null>(null);
  const toggle = useMut((s: Staff) => api(`/admin/staff/${s.id}`, { method: 'PATCH', body: { isActive: !s.isActive } }), {
    success: (_, s) => (s.isActive ? 'Đã khoá tài khoản' : 'Đã mở khoá tài khoản'),
    invalidate: [['staff']],
    onSuccess: () => setLock(null),
  });

  return (
    <RequirePerm perm={Permission.StaffManage}>
      <PageHeader
        title="Nhân viên"
        description="Tài khoản nội bộ và vai trò"
        actions={
          <Button onClick={() => setDialog({})}>
            <Plus className="h-4 w-4" /> Thêm nhân viên
          </Button>
        }
      />
      <Card>
        <DataTable
          rows={data}
          loading={isLoading}
          rowKey={(s) => s.id}
          empty={<EmptyState icon={<UserCog className="h-5 w-5" />} title="Chưa có nhân viên" />}
          columns={[
            {
              key: 'n',
              header: 'Nhân viên',
              render: (s) => (
                <div>
                  <p className="font-medium">
                    {s.fullName} {s.id === me.id && <Badge tone="pink">Bạn</Badge>}
                  </p>
                  <p className="text-xs text-muted">
                    {s.email}
                    {s.phone ? ` · ${s.phone}` : ''}
                  </p>
                </div>
              ),
            },
            { key: 'r', header: 'Vai trò', render: (s) => <Badge tone={s.role.code === 'OWNER' ? 'purple' : 'blue'}>{s.role.name}</Badge> },
            {
              key: 's',
              header: 'Trạng thái',
              render: (s) => <StaffStatus staff={s} />,
            },
            { key: 'l', header: 'Đăng nhập gần nhất', render: (s) => <span className="text-xs">{formatDate(s.lastLoginAt, true)}</span> },
            { key: 'c', header: 'Ngày tạo', render: (s) => <span className="text-xs text-muted">{formatDate(s.createdAt)}</span> },
            {
              key: 'a',
              header: '',
              className: 'text-right',
              // Only an owner may change owner accounts (enforced by the API as well).
              render: (s) => s.role.code === RoleCode.Owner && me.roleCode !== RoleCode.Owner ? null : (
                <div className="flex justify-end">
                  <Button size="icon" variant="ghost" aria-label="Sửa" title="Sửa" onClick={() => setDialog({ editing: s })}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label="Đặt lại mật khẩu" title="Đặt lại mật khẩu" onClick={() => setPw(s)}>
                    <KeyRound className="h-3.5 w-3.5" />
                  </Button>
                  {s.id !== me.id && (
                    <Button size="icon" variant="ghost" aria-label={s.isActive ? 'Khoá' : 'Mở khoá'} title={s.isActive ? 'Khoá' : 'Mở khoá'} onClick={() => setLock(s)}>
                      {s.isActive ? <Lock className="h-3.5 w-3.5 text-red-500" /> : <Unlock className="h-3.5 w-3.5 text-emerald-600" />}
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>
      {dialog && <StaffDialog editing={dialog.editing} onClose={() => setDialog(null)} />}
      {pw && <PasswordDialog staff={pw} onClose={() => setPw(null)} />}
      <ConfirmDialog
        open={!!lock}
        onClose={() => setLock(null)}
        onConfirm={() => lock && toggle.mutate(lock)}
        loading={toggle.isPending}
        danger={lock?.isActive}
        title={lock?.isActive ? `Khoá tài khoản ${lock.fullName}?` : `Mở khoá ${lock?.fullName ?? ''}?`}
        message={lock?.isActive ? 'Nhân viên bị đăng xuất ngay và không thể đăng nhập cho đến khi được mở khoá.' : undefined}
        confirmText={lock?.isActive ? 'Khoá' : 'Mở khoá'}
      />
    </RequirePerm>
  );
}
