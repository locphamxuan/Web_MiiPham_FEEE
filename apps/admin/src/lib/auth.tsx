'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import type { Permission } from '@b2b/shared';
import { api, ApiError, AUTH_EXPIRED_EVENT } from './api';
import type { Me } from './types';

interface AuthContextValue {
  me: Me;
  /** True when the user holds every listed permission. */
  can: (...perms: Permission[]) => boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthGate>');
  return ctx;
}

export const ME_KEY = ['auth', 'me'] as const;

export function AuthGate({ children, fallback }: Readonly<{ children: React.ReactNode; fallback: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const { data: me, error, isPending } = useQuery({ queryKey: ME_KEY, queryFn: () => api<Me>('/admin/auth/me'), retry: false, staleTime: 5 * 60_000 });

  const toLogin = useCallback(() => {
    qc.clear();
    router.replace(`/dang-nhap?next=${encodeURIComponent(pathname)}`);
  }, [qc, router, pathname]);

  useEffect(() => {
    if (error instanceof ApiError && error.status === 401) toLogin();
  }, [error, toLogin]);

  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, toLogin);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, toLogin);
  }, [toLogin]);

  const value = useMemo<AuthContextValue | null>(() => {
    if (!me) return null;
    const set = new Set(me.permissions);
    return {
      me,
      can: (...perms) => perms.every((p) => set.has(p)),
      logout: async () => {
        await api('/admin/auth/logout', { method: 'POST' }).catch(() => undefined);
        qc.clear();
        router.replace('/dang-nhap');
      },
    };
  }, [me, qc, router]);

  if (isPending || !value) {
    if (error && !(error instanceof ApiError && error.status === 401)) {
      return (
        <div className="grid min-h-screen place-items-center p-6 text-center">
          <div>
            <p className="font-semibold">Không kết nối được máy chủ</p>
            <p className="mt-1 text-sm text-muted">{error.message}</p>
            <button className="mt-4 text-sm font-medium text-brand-600 underline" onClick={() => qc.invalidateQueries({ queryKey: ME_KEY })}>
              Thử lại
            </button>
          </div>
        </div>
      );
    }
    return <>{fallback}</>;
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Renders children only when the current user holds all permissions. */
export function Can({ perm, children, fallback = null }: Readonly<{ perm: Permission | Permission[]; children: React.ReactNode; fallback?: React.ReactNode }>) {
  const { can } = useAuth();
  const perms = Array.isArray(perm) ? perm : [perm];
  return <>{can(...perms) ? children : fallback}</>;
}
