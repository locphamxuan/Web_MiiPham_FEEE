'use client';

import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';
import type { PricedCart } from './types';
import type { CartLine } from '@/providers/CartProvider';

/** Prices the browser cart on the server (POST /store/cart/price), debounced on quantity changes. */
export function usePricedCart(lines: CartLine[], ready = true) {
  const [data, setData] = useState<PricedCart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const key = JSON.stringify(lines.map((l) => [l.variantId, l.qty]));

  useEffect(() => {
    if (!ready) return;
    const items = lines.map((l) => ({ variantId: l.variantId, qty: l.qty }));
    if (!items.length) {
      setData({ items: [], subtotal: 0, canOrder: false, canRequestQuote: false });
      setLoading(false);
      return;
    }
    const id = ++seq.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api<PricedCart>('/store/cart/price', { method: 'POST', body: { items } });
        if (id === seq.current) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (id === seq.current) setError(err instanceof ApiError ? err.message : 'Không thể tính giá giỏ hàng');
      } finally {
        if (id === seq.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return { data, loading, error };
}
