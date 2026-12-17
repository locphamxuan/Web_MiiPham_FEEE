'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { passwordSchema } from '@b2b/shared';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';

export function ResetPasswordForm({ token }: Readonly<{ token: string }>) {
  const t = useTranslations('auth');
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!token) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{t('missingToken')}</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    const check = passwordSchema.safeParse(password);
    if (!check.success) errs.password = check.error.issues[0]?.message ?? t('passwordMin');
    if (confirm !== password) errs.confirm = t('passwordMismatch');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setFormError(null);
    try {
      await api('/store/auth/reset-password', { method: 'POST', body: { token, password } });
      toast.success(t('resetSuccess'));
      router.replace('/dang-nhap');
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Input label={t('newPassword')} type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint={t('passwordMin')} />
      <Input label={t('confirmPassword')} type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
      {formError && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        {t('reset')}
      </Button>
    </form>
  );
}
