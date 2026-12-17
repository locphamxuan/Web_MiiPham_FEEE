'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Customer } from '@/lib/types';

interface AuthContextValue {
  user: Customer | null;
  /** true until the first /store/auth/me call settles. */
  loading: boolean;
  reload: () => Promise<Customer | null>;
  setUser: (u: Customer | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMe(): Promise<Customer | null> {
  try {
    return await api<Customer>('/store/auth/me');
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) return null;
    // /store/auth/* is excluded from api()'s auto-refresh, so rotate the session here once.
    const refreshed = await fetch('/api/v1/store/auth/refresh', { method: 'POST', credentials: 'include' }).then((r) => r.ok).catch(() => false);
    if (!refreshed) return null;
    return api<Customer>('/store/auth/me').catch(() => null);
  }
}

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const me = await fetchMe();
    setUser(me);
    setLoading(false);
    return me;
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const logout = useCallback(async () => {
    await api('/store/auth/logout', { method: 'POST' }).catch(() => undefined);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, reload, setUser, logout }), [user, loading, reload, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
