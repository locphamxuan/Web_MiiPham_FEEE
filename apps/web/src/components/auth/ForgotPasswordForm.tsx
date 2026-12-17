'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';

export function ForgotPasswordForm() {
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().toLowerCase().email('Email không hợp lệ').safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setError(undefined);
    setBusy(true);
    try {
      await api('/store/auth/forgot-password', { method: 'POST', body: { email: parsed.data } });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) return <output className="block rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{t('forgotSent')}</output>;
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Input label={t('email')} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        {t('sendLink')}
      </Button>
    </form>
  );
}
