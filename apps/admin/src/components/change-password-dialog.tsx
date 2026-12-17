'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { staffChangePasswordSchema } from '@b2b/shared';
import { Button, Dialog, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useMut } from '@/lib/hooks';

const schema = staffChangePasswordSchema.and(z.object({ confirm: z.string() })).refine((v) => v.confirm === v.newPassword, {
  message: 'Mật khẩu nhập lại không khớp',
  path: ['confirm'],
});
type Values = z.infer<typeof schema>;

/** Staff change their own password; the API signs out their other devices and renews this session. */
export function ChangePasswordDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  const m = useMut(({ confirm: _confirm, ...body }: Values) => api('/admin/auth/change-password', { method: 'POST', body }), {
    success: 'Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.',
    onSuccess: onClose,
  });
  const submit = handleSubmit((v) => m.mutate(v));
  const e = formState.errors;
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Đổi mật khẩu"
      description="Tối thiểu 10 ký tự, gồm cả chữ và số."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Đổi mật khẩu
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-3">
        <Field label="Mật khẩu hiện tại" required error={e.currentPassword?.message}>
          <Input type="password" autoComplete="current-password" {...register('currentPassword')} />
        </Field>
        <Field label="Mật khẩu mới" required error={e.newPassword?.message}>
          <Input type="password" autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <Field label="Nhập lại mật khẩu mới" required error={e.confirm?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirm')} />
        </Field>
      </form>
    </Dialog>
  );
}
