/**
 * The cart lives in a first-party cookie, not in localStorage. A cookie holds about 4 KB, so only
 * "variantId.qty" pairs are kept (joined with "~"); names, pictures and prices come from the API.
 */
const COOKIE = 'xq-cart';
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
/** Where the cart was kept before; read once so nobody loses a cart. */
const OLD_STORAGE_KEY = 'b2b-cart-v1';

export const MAX_CART_LINES = 100;
export const MAX_CART_QTY = 1_000_000;

export interface StoredLine {
  variantId: string;
  qty: number;
}

const isValid = (l: StoredLine) => /^[a-z0-9_-]{8,40}$/i.test(l.variantId) && Number.isInteger(l.qty) && l.qty >= 1 && l.qty <= MAX_CART_QTY;

export function readCart(): StoredLine[] {
  const raw = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw) return [];
  return raw
    .slice(COOKIE.length + 1)
    .split('~')
    .map((pair) => {
      const [variantId = '', qty] = pair.split('.');
      return { variantId, qty: Number(qty) };
    })
    .filter(isValid)
    .slice(0, MAX_CART_LINES);
}

export function writeCart(lines: StoredLine[]) {
  const value = lines.map((l) => `${l.variantId}.${l.qty}`).join('~');
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE}=${value}; Path=/; Max-Age=${lines.length ? MAX_AGE_SECONDS : 0}; SameSite=Lax${secure}`;
}

/** Moves a cart saved by an earlier version of the site into the cookie, then forgets the old copy. */
export function migrateStoredCart() {
  try {
    const raw = localStorage.getItem(OLD_STORAGE_KEY);
    if (!raw) return;
    const old = JSON.parse(raw) as unknown;
    if (Array.isArray(old) && !readCart().length) writeCart((old as StoredLine[]).filter(isValid).slice(0, MAX_CART_LINES));
    localStorage.removeItem(OLD_STORAGE_KEY);
  } catch {
    /* storage blocked or unreadable: start with the cookie cart */
  }
}
