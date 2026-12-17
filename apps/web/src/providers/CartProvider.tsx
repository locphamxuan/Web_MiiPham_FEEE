'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/** A cart line stored in the browser. Only ids + qty are kept; prices always come from POST /store/cart/price. */
export interface CartLine {
  variantId: string;
  qty: number;
  /** Display hints so the cart can render instantly before the server responds. */
  productName?: string;
  productSlug?: string;
  variantName?: string;
  image?: string | null;
  note?: string;
}

interface CartContextValue {
  lines: CartLine[];
  ready: boolean;
  count: number;
  add: (line: CartLine) => void;
  setQty: (variantId: string, qty: number) => void;
  setNote: (variantId: string, note: string) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

const KEY = 'b2b-cart-v1';
const CartContext = createContext<CartContextValue | null>(null);

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => typeof l.variantId === 'string' && Number.isInteger(l.qty) && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(read());
    setReady(true);
    // Keep tabs in sync.
    const onStorage = (e: StorageEvent) => e.key === KEY && setLines(read());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((fn: (prev: CartLine[]) => CartLine[]) => {
    setLines((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage full / disabled – cart stays in memory */
      }
      return next;
    });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      ready,
      count: lines.length,
      add: (line) =>
        update((prev) => {
          const i = prev.findIndex((l) => l.variantId === line.variantId);
          if (i < 0) return [...prev, line];
          const copy = [...prev];
          copy[i] = { ...copy[i]!, ...line, qty: copy[i]!.qty + line.qty };
          return copy;
        }),
      setQty: (variantId, qty) => update((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, qty: Math.max(1, Math.min(1_000_000, Math.floor(qty) || 1)) } : l))),
      setNote: (variantId, note) => update((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, note } : l))),
      remove: (variantId) => update((prev) => prev.filter((l) => l.variantId !== variantId)),
      clear: () => update(() => []),
    }),
    [lines, ready, update],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
