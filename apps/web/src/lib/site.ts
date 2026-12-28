// Static storefront configuration.
import type { PostTopic } from '@b2b/shared';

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

/** Attribute filters of the product listing (GET /store/products/facets). Values are joined with "|" in the URL. */
export const FACET_KEYS = ['need', 'skin', 'nutrient', 'form', 'age', 'origin'] as const;

/** News topics; each slug is also the slug of the matching product category. */
export const NEWS_TOPICS = [
  { slug: 'my-pham', topic: 'COSMETICS' },
  { slug: 'thuc-pham-chuc-nang', topic: 'SUPPLEMENTS' },
  { slug: 'sam-han-quoc', topic: 'GINSENG' },
] as const satisfies readonly { slug: string; topic: PostTopic }[];

/** Joins a shipping address into one line. */
export const joinAddress = (a: { address?: string | null; ward?: string | null; district?: string | null; province?: string | null }) =>
  [a.address, a.ward, a.district, a.province].filter(Boolean).join(', ');
