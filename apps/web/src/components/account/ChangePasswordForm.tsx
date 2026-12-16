'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { changePasswordSchema } from '@b2b/shared';
import { api } from '@/lib/api';
import { errorMessage, zodFieldErrors } from '@/lib/form';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';

export function ChangePasswordForm() {
  const t = useTranslations('auth');
  const ta = useTranslations('account');
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse({ currentPassword: form.currentPassword, newPassword: form.newPassword });
    const errs: typeof errors = parsed.success ? {} : zodFieldErrors(parsed.error);
    if (!form.currentPassword) errs.currentPassword = t('currentPassword');
    if (form.confirm !== form.newPassword) errs.confirm = t('passwordMismatch');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api('/store/auth/change-password', { method: 'POST', body: { currentPassword: form.currentPassword, newPassword: form.newPassword } });
      toast.success(ta('passwordChanged'));
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{ta('password')}</h1>
      <Card className="max-w-lg">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Input label={t('currentPassword')} type="password" required autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
          <Input label={t('newPassword')} type="password" required autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} error={errors.newPassword} hint={t('passwordMin')} />
          <Input label={t('confirmPassword')} type="password" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          <Button type="submit" loading={busy}>
            {ta('password')}
          </Button>
        </form>
      </Card>
    </div>
  );
}
