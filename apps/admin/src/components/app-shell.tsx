'use client';
import { ChevronDown, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChangePasswordDialog } from '@/components/change-password-dialog';
import { Permission } from '@b2b/shared';
import { XqMark } from '@b2b/ui';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/format';
import { NAV, ROLE_LABEL } from '@/lib/nav';
import { useReceiptSummary } from '@/lib/goods-receipts';

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ collapsed, onNavigate }: Readonly<{ collapsed: boolean; onNavigate?: () => void }>) {
  const pathname = usePathname();
  const { can } = useAuth();
  const { data: receipts } = useReceiptSummary(can(Permission.ReceiptApprove));
  const badges = { pendingReceipts: receipts?.counts.SUBMITTED ?? 0 };
  return (
    <nav aria-label="Menu chính" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-4 [scrollbar-color:var(--color-brand-700)_transparent] [scrollbar-width:thin]">
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.perm || can(i.perm));
        if (!items.length) return null;
        return (
          <div key={g.label}>
            {!collapsed && <p className="mb-1 px-2.5 text-[10px] font-semibold tracking-wider text-brand-300 uppercase">{g.label}</p>}
            <ul className="space-y-0.5">
              {items.map((i) => {
                const active = isActive(pathname, i.href);
                const count = i.badge ? badges[i.badge] : 0;
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      onClick={onNavigate}
                      title={collapsed ? i.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-gold-400',
                        active ? 'bg-white/12 font-medium text-white' : 'text-brand-100/80 hover:bg-white/7 hover:text-white',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-0.75 animate-grow-y rounded-full bg-gold-400" aria-hidden />}
                      <i.icon className={cn('h-4 w-4 shrink-0 transition-[scale] duration-300 ease-spring group-hover:scale-120', active && 'text-gold-400')} aria-hidden />
                      {!collapsed && <span className="truncate">{i.label}</span>}
                      {count > 0 && (
                        <span
                          key={count}
                          className={cn(
                            'grid h-4.5 min-w-4.5 animate-bump place-items-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-brand-950 tabular-nums',
                            collapsed ? 'absolute top-0 right-1' : 'ml-auto',
                          )}
                        >
                          {count}
                          <span className="sr-only"> chờ xử lý</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: Readonly<{ collapsed: boolean }>) {
  return (
    <Link href="/" className={cn('flex h-14 items-center gap-2 border-b border-white/10 px-4 text-white', collapsed && 'justify-center px-0')}>
      <XqMark className="h-8 w-8 text-brand-600" />
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-sm font-semibold" translate="no">XQ Beauty &amp; Health</span>
          <span className="block text-[10px] text-brand-200">Quản trị nội bộ</span>
        </span>
      )}
    </Link>
  );
}

function UserMenu() {
  const { me, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const initials = me.fullName.split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-brand-50">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{initials}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[13px] font-medium">{me.fullName}</span>
          <span className="block text-[11px] text-muted">{ROLE_LABEL[me.roleCode] ?? me.roleCode}</span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-muted" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-1 w-56 origin-top-right animate-pop rounded-xl border border-line bg-white p-1.5 shadow-lg">
          <div className="border-b border-line px-2.5 pt-1 pb-2 text-xs">
            <p className="font-medium">{me.fullName}</p>
            <p className="truncate text-muted">{me.email}</p>
          </div>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              setChangingPassword(true);
            }}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm hover:bg-brand-50"
          >
            <KeyRound className="h-4 w-4" /> Đổi mật khẩu
          </button>
          <button role="menuitem" type="button" onClick={() => logout()} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-red-600 hover:bg-red-50">
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      )}
      {changingPassword && <ChangePasswordDialog onClose={() => setChangingPassword(false)} />}
    </div>
  );
}

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    setCollapsed(localStorage.getItem('admin.sidebar') === 'collapsed');
  }, []);
  useEffect(() => setMobileOpen(false), [pathname]);
  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem('admin.sidebar', c ? 'open' : 'collapsed');
      return !c;
    });
  };
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">
        Bỏ qua menu
      </a>
      {/* Desktop sidebar */}
      <aside className={cn('fixed inset-y-0 left-0 z-30 hidden flex-col bg-linear-to-b from-brand-900 to-brand-950 transition-[width] duration-300 lg:flex print:hidden', collapsed ? 'w-16' : 'w-60')}>
        <Brand collapsed={collapsed} />
        <Sidebar collapsed={collapsed} />
        <button type="button" onClick={toggle} className="flex h-11 items-center justify-center gap-2 border-t border-white/10 text-xs text-brand-200 transition-colors hover:text-white" aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}>
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : (<><PanelLeftClose className="h-4 w-4" /> Thu gọn</>)}
        </button>
      </aside>
      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden">
          <button type="button" tabIndex={-1} aria-label="Đóng menu" className="absolute inset-0 animate-fade cursor-default bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 animate-drawer flex-col bg-linear-to-b from-brand-900 to-brand-950 text-white shadow-xl">
            <div className="flex items-center justify-between pr-2">
              <Brand collapsed={false} />
              <button type="button" aria-label="Đóng menu" onClick={() => setMobileOpen(false)} className="rounded-md p-1.5 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
      <div className={cn('transition-[padding] duration-300', collapsed ? 'lg:pl-16' : 'lg:pl-60', 'print:pl-0')}>
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6 print:hidden">
          <button type="button" className="rounded-md p-1.5 hover:bg-brand-50 lg:hidden" aria-label="Mở menu" onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <UserMenu />
        </header>
        <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 print:max-w-none print:p-0">
          <div key={pathname} className="animate-rise">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
