'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MAX_CART_LINES, MAX_CART_QTY, migrateStoredCart, readCart, writeCart, type StoredLine } from '@/lib/cart-cookie';

/** A cart line. Only id + qty are stored (cookie); prices always come from POST /store/cart/price. */
export interface CartLine extends StoredLine {
  /** Kept in memory only, so a line just added has a name before the server responds. */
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
  /** Returns false when the cart is full and the line was not added. */
  add: (line: CartLine) => boolean;
  setQty: (variantId: string, qty: number) => void;
  setNote: (variantId: string, note: string) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const clampQty = (qty: number) => Math.max(1, Math.min(MAX_CART_QTY, Math.floor(qty) || 1));

export function CartProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const memory = useRef<CartLine[]>([]);

  /** The cookie decides what is in the cart (another tab may have changed it); memory adds names and notes. */
  const load = useCallback((): CartLine[] => {
    if (!navigator.cookieEnabled) return memory.current;
    const known = new Map(memory.current.map((l) => [l.variantId, l]));
    return readCart().map((l) => ({ ...known.get(l.variantId), ...l }));
  }, []);

  const save = useCallback((next: CartLine[]) => {
    memory.current = next;
    setLines(next);
    if (navigator.cookieEnabled) writeCart(next);
  }, []);

  useEffect(() => {
    const sync = () => {
      memory.current = load();
      setLines(memory.current);
    };
    migrateStoredCart();
    sync();
    setReady(true);
    // Cookies have no change event: re-read when the customer comes back to this tab.
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, [load]);

  const value = useMemo<CartContextValue>(() => {
    const patch = (variantId: string, change: Partial<CartLine>) => save(load().map((l) => (l.variantId === variantId ? { ...l, ...change } : l)));
    return {
      lines,
      ready,
      count: lines.length,
      add: (line) => {
        const current = load();
        const existing = current.find((l) => l.variantId === line.variantId);
        if (!existing && current.length >= MAX_CART_LINES) return false;
        if (existing) patch(line.variantId, { ...line, qty: clampQty(existing.qty + line.qty) });
        else save([...current, line]);
        return true;
      },
      setQty: (variantId, qty) => patch(variantId, { qty: clampQty(qty) }),
      setNote: (variantId, note) => patch(variantId, { note }),
      remove: (variantId) => save(load().filter((l) => l.variantId !== variantId)),
      clear: () => save([]),
    };
  }, [lines, ready, load, save]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
