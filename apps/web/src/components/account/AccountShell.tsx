'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FileText, KeyRound, LogOut, Package, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useAuth } from '@/providers/AuthProvider';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate, cn } from '@/lib/format';

/** Client-side guard: redirects to /dang-nhap when /store/auth/me is 401. */
export function AccountShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace(`/dang-nhap?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, pathname, router]);

  if (loading || !user) return <Spinner className="py-24" label={tc('loading')} />;

  const nav = [
    { href: '/tai-khoan', label: t('profile'), Icon: User, exact: true },
    { href: '/tai-khoan/don-hang', label: t('orders'), Icon: Package },
    { href: '/tai-khoan/yeu-cau-bao-gia', label: t('rfqs'), Icon: FileText },
    { href: '/tai-khoan/doi-mat-khau', label: t('password'), Icon: KeyRound },
  ];
  return (
    <div className="container-page grid gap-8 pt-8 lg:grid-cols-[260px_1fr]">
      <aside className="h-fit rounded-card border border-line bg-white p-4">
        <div className="flex items-center gap-3 border-b border-line px-2 pb-4">
          <span className="grid size-11 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">{user.fullName.trim().charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{t('hello', { name: user.fullName })}</p>
            <p className="truncate text-xs text-muted">{t('memberSince', { date: formatDate(user.createdAt) })}</p>
          </div>
        </div>
        <nav aria-label={t('title')} className="mt-3 flex gap-1 overflow-x-auto lg:flex-col">
          {nav.map(({ href, label, Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn('flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition', active ? 'bg-brand-50 font-medium text-brand-800' : 'text-ink hover:bg-brand-50/60')}
              >
                <Icon className="size-4" aria-hidden /> {label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={async () => {
              await logout();
              toast.success(t('loggedOut'));
              router.replace('/');
            }}
            className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-muted hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="size-4" aria-hidden /> {t('logout')}
          </button>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
