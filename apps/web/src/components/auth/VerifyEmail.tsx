'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import { useAuth } from '@/providers/AuthProvider';
import { Spinner } from '@/components/ui/Spinner';

export function VerifyEmail({ token }: Readonly<{ token: string }>) {
  const t = useTranslations('auth');
  const { reload } = useAuth();
  const [state, setState] = useState<{ status: 'loading' | 'ok' | 'error'; message?: string; claimed?: boolean }>({ status: token ? 'loading' : 'error', message: token ? undefined : t('missingToken') });
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true; // tokens are single-use: never post twice (React strict mode)
    api<{ claimed?: boolean }>('/store/auth/verify-email', { method: 'POST', body: { token } })
      .then((res) => {
        setState({ status: 'ok', claimed: res?.claimed });
        if (!res?.claimed) void reload();
      })
      .catch((err) => setState({ status: 'error', message: errorMessage(err) }));
  }, [token, reload]);

  if (state.status === 'loading') return <Spinner label={t('verifying')} />;
  const ok = state.status === 'ok';
  let message = state.message;
  if (ok) message = state.claimed ? t('claimed') : t('verified');
  return (
    <div className="text-center">
      {ok ? <CheckCircle2 className="mx-auto size-12 text-emerald-500" aria-hidden /> : <XCircle className="mx-auto size-12 text-red-500" aria-hidden />}
      <output className="mt-3 block text-sm text-ink">{message}</output>
      <Link href={ok && !state.claimed ? '/tai-khoan' : '/dang-nhap'} className="mt-5 inline-block text-sm font-medium text-brand-700 hover:underline">
        {t('backToLogin')}
      </Link>
    </div>
  );
}
