// Static storefront configuration.

/**
 * Static CMS pages linked from the footer. The API has no public "list pages" endpoint,
 * so the slugs seeded by apps/api/prisma/seed.ts are listed here.
 */
export const POLICY_PAGES = [
  { slug: 'gioi-thieu', title: 'Giới thiệu' },
  { slug: 'chinh-sach-giao-hang', title: 'Chính sách giao hàng' },
  { slug: 'chinh-sach-doi-tra', title: 'Chính sách đổi trả' },
  { slug: 'chinh-sach-thanh-toan', title: 'Chính sách thanh toán' },
  { slug: 'chinh-sach-bao-mat', title: 'Chính sách bảo mật' },
] as const;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const PRODUCT_SORTS = ['newest', 'price_asc', 'price_desc', 'name'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export function vietQrUrl(bank: { bankBin: string; accountNo: string; accountName: string }, amount: number | null, memo: string) {
  const q = new URLSearchParams({ addInfo: memo, accountName: bank.accountName });
  if (amount && amount > 0) q.set('amount', String(amount));
  return `https://img.vietqr.io/image/${bank.bankBin}-${bank.accountNo}-compact2.png?${q}`;
}

/** Joins a shipping address into one line. */
export const joinAddress = (a: { address?: string | null; ward?: string | null; district?: string | null; province?: string | null }) =>
  [a.address, a.ward, a.district, a.province].filter(Boolean).join(', ');
