import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AuthCard } from '@/components/auth/AuthCard';
import { LoginForm } from '@/components/auth/LoginForm';
import { safeNext } from '@/lib/safe-next';

export const metadata: Metadata = { title: 'Đăng nhập', robots: { index: false } };

export default async function LoginPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [sp, t] = await Promise.all([searchParams, getTranslations('auth')]);
  const next = safeNext(sp.next);
  const registerHref = next === '/tai-khoan' ? '/dang-ky' : '/dang-ky?next=' + encodeURIComponent(next);
  return (
    <AuthCard
      title={t('loginTitle')}
      description={t('loginDesc')}
      footer={
        <>
          {t('noAccount')}{' '}
          <Link href={registerHref} className="font-medium text-brand-700 hover:underline">
            {t('register')}
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthCard>
  );
}
