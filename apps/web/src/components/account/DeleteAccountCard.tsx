'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';

/** Right to erasure (Decree 13/2023): the customer deletes their own account after re-entering the password. */
export function DeleteAccountCard() {
  const ta = useTranslations('account');
  const router = useRouter();
  const { setUser } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return setError(ta('deleteConfirmLabel'));
    setBusy(true);
    setError(undefined);
    try {
      await api('/store/auth/me', { method: 'DELETE', body: { password } });
      setUser(null);
      toast.success(ta('deleted'));
      router.replace('/');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Card className="max-w-lg border-red-200">
      <h2 className="text-lg font-semibold text-red-700">{ta('deleteTitle')}</h2>
      <p className="mt-2 text-sm text-muted">{ta('deleteDesc')}</p>
      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <Input label={ta('deleteConfirmLabel')} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
        <Button type="submit" variant="danger" loading={busy}>
          {ta('deleteButton')}
        </Button>
      </form>
    </Card>
  );
}
