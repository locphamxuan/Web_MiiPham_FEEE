'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { registerSchema } from '@b2b/shared';
import { api } from '@/lib/api';
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from '@/lib/form';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';

export function RegisterForm({ next }: { next: string }) {
  const t = useTranslations('auth');
  const router = useRouter();
  const { reload } = useAuth();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', companyName: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { confirm, ...data } = form;
    const parsed = registerSchema.safeParse({ ...data, companyName: data.companyName.trim() || undefined });
    const errs = parsed.success ? {} : zodFieldErrors(parsed.error);
    if (confirm !== form.password) errs.confirm = t('passwordMismatch');
    setErrors(errs);
    if (!parsed.success || errs.confirm) return;
    setFormError(null);
    setBusy(true);
    try {
      await api('/store/auth/register', { method: 'POST', body: parsed.data });
      await reload();
      toast.success(t('registerSuccess'));
      router.replace(next);
    } catch (err) {
      setErrors(apiFieldErrors(err));
      setFormError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Input label={t('fullName')} required autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
      <Input label={t('email')} type="email" required autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
      <Input label={t('phone')} type="tel" required autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
      <Input label={t('companyName')} autoComplete="organization" value={form.companyName} onChange={set('companyName')} error={errors.companyName} />
      <Input label={t('password')} type="password" required autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint={t('passwordMin')} />
      <Input label={t('confirmPassword')} type="password" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
      {formError && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        {t('register')}
      </Button>
    </form>
  );
}
