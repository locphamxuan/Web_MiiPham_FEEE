import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AuthCard } from '@/components/auth/AuthCard';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';

export const metadata: Metadata = { title: 'Đặt lại mật khẩu', robots: { index: false } };

export default async function ResetPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [sp, t] = await Promise.all([searchParams, getTranslations('auth')]);
  return (
    <AuthCard title={t('resetTitle')} description={t('resetDesc')}>
      <ResetPasswordForm token={typeof sp.token === 'string' ? sp.token : ''} />
    </AuthCard>
  );
}
