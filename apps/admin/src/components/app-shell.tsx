'use client';
import { ChevronDown, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChangePasswordDialog } from '@/components/change-password-dialog';
import { XqMark } from '@b2b/ui';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/format';
import { NAV, ROLE_LABEL } from '@/lib/nav';

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ collapsed, onNavigate }: Readonly<{ collapsed: boolean; onNavigate?: () => void }>) {
  const pathname = usePathname();
  const { can } = useAuth();
  return (
    <nav aria-label="Menu chính" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-4">
      {NAV.map((g) => {
        const items = g.items.filter((i) => !i.perm || can(i.perm));
        if (!items.length) return null;
        return (
          <div key={g.label}>
            {!collapsed && <p className="mb-1 px-2.5 text-[10px] font-semibold tracking-wider text-muted/80 uppercase">{g.label}</p>}
            <ul className="space-y-0.5">
              {items.map((i) => {
                const active = isActive(pathname, i.href);
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      onClick={onNavigate}
                      title={collapsed ? i.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
                        active ? 'bg-brand-600 font-medium text-white shadow-sm' : 'text-ink/75 hover:bg-brand-50 hover:text-ink',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      <i.icon className="h-4 w-4 shrink-0" aria-hidden />
                      {!collapsed && <span className="truncate">{i.label}</span>}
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
    <Link href="/" className={cn('flex h-14 items-center gap-2 border-b border-line px-4', collapsed && 'justify-center px-0')}>
      <XqMark className="h-8 w-8 text-brand-700" />
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-sm font-semibold" translate="no">Công ty XQ</span>
          <span className="block text-[10px] text-muted">Quản trị nội bộ</span>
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
        <div role="menu" className="absolute right-0 z-40 mt-1 w-56 rounded-xl border border-line bg-white p-1.5 shadow-lg">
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
      <aside className={cn('fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-white transition-[width] lg:flex print:hidden', collapsed ? 'w-16' : 'w-60')}>
        <Brand collapsed={collapsed} />
        <Sidebar collapsed={collapsed} />
        <button type="button" onClick={toggle} className="flex h-11 items-center justify-center gap-2 border-t border-line text-xs text-muted hover:text-ink" aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}>
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : (<><PanelLeftClose className="h-4 w-4" /> Thu gọn</>)}
        </button>
      </aside>
      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden">
          <button type="button" tabIndex={-1} aria-label="Đóng menu" className="absolute inset-0 cursor-default bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between pr-2">
              <Brand collapsed={false} />
              <button type="button" aria-label="Đóng menu" onClick={() => setMobileOpen(false)} className="rounded-md p-1.5 hover:bg-brand-50">
                <X className="h-4 w-4" />
              </button>
            </div>
            <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
      <div className={cn('transition-[padding]', collapsed ? 'lg:pl-16' : 'lg:pl-60', 'print:pl-0')}>
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6 print:hidden">
          <button type="button" className="rounded-md p-1.5 hover:bg-brand-50 lg:hidden" aria-label="Mở menu" onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <UserMenu />
        </header>
        <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
