import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AuthCard } from '@/components/auth/AuthCard';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { safeNext } from '@/lib/safe-next';

export const metadata: Metadata = { title: 'Đăng ký tài khoản', description: 'Đăng ký tài khoản miễn phí để đặt hàng nhanh và theo dõi đơn.' };

export default async function RegisterPage({ searchParams }: Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [sp, t] = await Promise.all([searchParams, getTranslations('auth')]);
  const next = safeNext(sp.next);
  return (
    <AuthCard
      title={t('registerTitle')}
      description={t('registerDesc')}
      footer={
        <>
          {t('haveAccount')}{' '}
          <Link href="/dang-nhap" className="font-medium text-brand-700 hover:underline">
            {t('login')}
          </Link>
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthCard>
  );
}
