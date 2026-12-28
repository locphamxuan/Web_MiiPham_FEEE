// Response shapes of the store API (see apps/api/src/modules/**/store controllers + public mappers).
import type { OrderStatus, PaymentMethod, PaymentStatus, PostTopic, PurchaseType, QuoteStatus, RfqStatus, StockStatus } from '@b2b/shared';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages?: number;
}

export interface CategoryNode {
  name: string;
  slug: string;
  imageUrl: string | null;
  isFeatured: boolean;
  description: string | null;
  children: CategoryNode[];
}

export interface Brand {
  name: string;
  slug: string;
  logoUrl: string | null;
  origin: string | null;
}

export interface ProductCard {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  image: { url: string; alt: string } | null;
  brand: { name: string; slug: string } | null;
  category: { name: string; slug: string };
  priceFrom: number | null;
  variantCount: number;
  stockStatus: StockStatus;
  isFeatured: boolean;
}

/** One filter group of the product listing with the number of products per value. */
export interface Facet {
  key: string;
  label: string;
  values: { value: string; count: number }[];
}

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  unit: string;
  basePrice: number | null;
  priceTiers: { minQty: number; unitPrice: number }[];
  stockStatus: StockStatus;
}

export interface ProductDetail extends Omit<ProductCard, 'brand' | 'category'> {
  description: string | null;
  origin: string | null;
  ingredients: string | null;
  usage: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
  brand: { name: string; slug: string; origin: string | null } | null;
  category: { name: string; slug: string; parent: { name: string; slug: string } | null };
  images: { url: string; alt: string }[];
  attributes: { name: string; value: string }[];
  variants: ProductVariant[];
}

export interface Banner {
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
}

export interface CmsPage {
  slug: string;
  title: string;
  content: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
}

export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string | null;
  coverUrl: string | null;
  topic: PostTopic | null;
  publishedAt: string | null;
}

export interface Post extends PostSummary {
  content: string;
  updatedAt: string;
}

export interface StoreSettings {
  company?: { name: string; phone: string; email: string; address: string; taxCode: string };
  social?: { facebook: string; instagram: string; zalo: string };
}

export interface BankInfo {
  bankBin: string;
  bankName: string;
  accountNo: string;
  accountName: string;
}

export type LineProblem = 'NOT_AVAILABLE' | 'PRICE_ON_REQUEST' | 'OUT_OF_STOCK';

export interface PricedLine {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  sku: string;
  image: string | null;
  qty: number;
  unitPrice: number | null;
  lineTotal: number | null;
  stockStatus: StockStatus;
  problems: LineProblem[];
}

export interface PricedCart {
  items: PricedLine[];
  subtotal: number;
  canOrder: boolean;
  canRequestQuote: boolean;
}

export interface OrderItem {
  productName: string;
  variantName: string;
  sku: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  code: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  purchaseType: PurchaseType;
  /** When the customer pressed "Tôi đã chuyển khoản" for the amount still due. */
  transferReportedAt: string | null;
  source: string;
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  taxCode: string | null;
  address: string;
  ward: string | null;
  district: string | null;
  province: string;
  note: string | null;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paidAmount: number;
  carrier: string | null;
  trackingCode: string | null;
  cancelReason: string | null;
  createdAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  items: OrderItem[];
  accessToken?: string;
  payment?: (BankInfo & { amount: number; memo: string; qrUrl: string }) | null;
}

export interface Rfq {
  code: string;
  status: RfqStatus;
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  note: string | null;
  createdAt: string;
  items: { productName: string; variantName: string; sku: string; qty: number; note: string | null }[];
  quotes: { code: string; status: QuoteStatus; total: number; validUntil: string; token?: string }[];
  orders: { code: string; status: OrderStatus }[];
  accessToken?: string;
}

export interface PublicQuote {
  code: string;
  status: QuoteStatus;
  validUntil: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  note: string | null;
  terms: string | null;
  rfq: { code: string; fullName: string; phone: string; email: string | null; companyName: string | null; taxCode: string | null };
  items: OrderItem[];
  order: { code: string; accessToken: string } | null;
}

export interface Customer {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  companyName: string | null;
  taxCode: string | null;
  address: string | null;
  ward: string | null;
  district: string | null;
  province: string | null;
  emailVerifiedAt: string | null;
  createdAt: string;
}
