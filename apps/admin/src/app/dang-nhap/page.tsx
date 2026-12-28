'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Lock, Mail } from 'lucide-react';
import { Aurora, XqMark } from '@b2b/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { loginSchema, type LoginInput } from '@b2b/shared';
import { Alert, Button, Field, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { ME_KEY } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await api('/admin/auth/login', { method: 'POST', body: values });
      await qc.invalidateQueries({ queryKey: ME_KEY });
      const next = new URLSearchParams(window.location.search).get('next');
      router.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-brand-900 p-4 text-white">
      <Aurora />
      <div className="w-full max-w-sm animate-rise">
        <div className="mb-6 flex flex-col items-center text-center">
          <XqMark className="h-14 w-14 animate-float text-brand-600" />
          <h1 className="mt-3 text-xl font-semibold">Đăng nhập quản trị</h1>
          <p className="text-sm text-brand-100">Dành cho nhân viên XQ Beauty &amp; Health</p>
        </div>
        <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-card bg-white p-6 text-ink shadow-2xl shadow-brand-950/50">
          {error && <Alert tone="error">{error}</Alert>}
          <Field label="Email" htmlFor="email" error={formState.errors.email?.message}>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
              <Input id="email" type="email" autoComplete="username" className="pl-9" aria-invalid={!!formState.errors.email} {...register('email')} />
            </div>
          </Field>
          <Field label="Mật khẩu" htmlFor="password" error={formState.errors.password?.message}>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
              <Input id="password" type="password" autoComplete="current-password" className="pl-9" aria-invalid={!!formState.errors.password} {...register('password')} />
            </div>
          </Field>
          <Button type="submit" className="sheen w-full" loading={formState.isSubmitting}>
            Đăng nhập
          </Button>
        </form>
      </div>
    </main>
  );
}
