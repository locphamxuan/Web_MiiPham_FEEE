'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, FileText, LogOut, Package, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useAuth } from '@/providers/AuthProvider';

export function AccountMenu() {
  const t = useTranslations('header');
  const ta = useTranslations('account');
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (loading) return <div className="size-11" aria-hidden />;

  if (!user) {
    return (
      <Link
        href="/dang-nhap"
        className="flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-400"
      >
        <User className="size-5" aria-hidden />
        <span className="hidden sm:inline">{t('login')}</span>
      </Link>
    );
  }

  const item = 'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400';
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-11 items-center gap-2 rounded-full px-2 text-sm font-medium text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400 sm:px-3"
      >
        <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{user.fullName.trim().charAt(0).toUpperCase()}</span>
        <span className="hidden max-w-32 truncate sm:inline">{user.fullName}</span>
        <ChevronDown className="hidden size-4 sm:block" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 origin-top-right animate-pop w-60 rounded-2xl border border-line bg-white p-2 shadow-xl shadow-brand-900/5">
          <p className="truncate px-3 py-2 text-xs text-muted">{user.email}</p>
          <Link role="menuitem" href="/tai-khoan" className={item} onClick={() => setOpen(false)}>
            <User className="size-4" aria-hidden /> {t('account')}
          </Link>
          <Link role="menuitem" href="/tai-khoan/don-hang" className={item} onClick={() => setOpen(false)}>
            <Package className="size-4" aria-hidden /> {t('myOrders')}
          </Link>
          <Link role="menuitem" href="/tai-khoan/yeu-cau-bao-gia" className={item} onClick={() => setOpen(false)}>
            <FileText className="size-4" aria-hidden /> {t('myRfqs')}
          </Link>
          <button
            role="menuitem"
            type="button"
            className={`${item} w-full text-left`}
            onClick={async () => {
              setOpen(false);
              await logout();
              toast.success(ta('loggedOut'));
              router.push('/');
            }}
          >
            <LogOut className="size-4" aria-hidden /> {t('logout')}
          </button>
        </div>
      )}
    </div>
  );
}
