'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { loginSchema } from '@b2b/shared';
import { api } from '@/lib/api';
import { errorMessage, zodFieldErrors, type FieldErrors } from '@/lib/form';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';

export function LoginForm({ next }: Readonly<{ next: string }>) {
  const t = useTranslations('auth');
  const router = useRouter();
  const { user, reload } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(zodFieldErrors(parsed.error));
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      await api('/store/auth/login', { method: 'POST', body: parsed.data });
      await reload();
      toast.success(t('loginSuccess'));
      router.replace(next);
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Input label={t('email')} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <Input label={t('password')} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
      <div className="text-right">
        <Link href="/quen-mat-khau" className="text-sm font-medium text-brand-700 hover:underline">
          {t('forgot')}
        </Link>
      </div>
      {formError && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        {t('login')}
      </Button>
    </form>
  );
}
