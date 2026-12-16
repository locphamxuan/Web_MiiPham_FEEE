'use client';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from './api';

interface MutOptions<TVars, TData> {
  success?: string | ((data: TData, vars: TVars) => string);
  /** Query keys (prefixes) to invalidate after success. */
  invalidate?: QueryKey[];
  onSuccess?: (data: TData, vars: TVars) => void;
  onError?: (e: unknown) => void;
}

/** Mutation with toast feedback and cache invalidation. */
export function useMut<TVars = void, TData = unknown>(fn: (vars: TVars) => Promise<TData>, opts: MutOptions<TVars, TData> = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, vars) => {
      if (opts.success) toast.success(typeof opts.success === 'function' ? opts.success(data, vars) : opts.success);
      await Promise.all((opts.invalidate ?? []).map((k) => qc.invalidateQueries({ queryKey: k })));
      opts.onSuccess?.(data, vars);
    },
    onError: (e) => {
      toast.error(errorMessage(e));
      opts.onError?.(e);
    },
  });
}

export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
