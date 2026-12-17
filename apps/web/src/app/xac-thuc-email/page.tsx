import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AuthCard } from '@/components/auth/AuthCard';
import { VerifyEmail } from '@/components/auth/VerifyEmail';

export const metadata: Metadata = { title: 'Xác minh email', robots: { index: false } };

export default async function VerifyEmailPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [sp, t] = await Promise.all([searchParams, getTranslations('auth')]);
  return (
    <AuthCard title={t('verifyTitle')}>
      <VerifyEmail token={typeof sp.token === 'string' ? sp.token : ''} />
    </AuthCard>
  );
}
