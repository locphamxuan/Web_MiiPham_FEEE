import type { AdCallToAction, AdCampaignStatus, AdObjective, GoodsReceiptStatus, OrderStatus, PaymentMethod, PaymentStatus, PostTopic, ProductStatus, PurchaseType, QuoteStatus, RfqStatus, SocialChannel, SocialPostStatus } from '@b2b/shared';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Me {
  id: string;
  email: string;
  fullName: string;
  roleCode: string;
  permissions: string[];
}

export interface StatusHistory {
  id: string;
  entityType: string;
  entityId: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  actorType: 'STAFF' | 'CUSTOMER' | 'SYSTEM';
  actorId: string | null;
  createdAt: string;
}

// ───── Catalog ─────
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  _count?: { products: number };
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  origin: string | null;
  description: string | null;
  isActive: boolean;
  _count?: { products: number };
}

export interface PriceTier {
  minQty: number;
  unitPrice: number;
}

export interface SupplyItem {
  id: string;
  supplierId: string;
  variantId: string;
  supplierSku: string | null;
  costPrice: number;
  moq: number;
  leadTimeDays: number | null;
  isPreferred: boolean;
  note: string | null;
  supplier?: { id: string; name: string; code: string };
  variant?: { id: string; sku: string; name: string; basePrice: number | null; product: { id: string; name: string } };
}

export interface Variant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  barcode: string | null;
  basePrice: number | null;
  unit: string;
  weightGram: number | null;
  stockOnHand: number;
  stockReserved: number;
  lowStockThreshold: number;
  allowBackorder: boolean;
  isActive: boolean;
  sortOrder: number;
  priceTiers: PriceTier[];
  supplyItems?: SupplyItem[];
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  priceFrom: number | null;
  isFeatured: boolean;
  updatedAt: string;
  category: { name: string } | null;
  brand: { name: string } | null;
  images: { url: string; alt: string | null }[];
  variants: { id: string; sku: string; basePrice: number | null; stockOnHand: number; stockReserved: number }[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  categoryId: string;
  brandId: string | null;
  status: ProductStatus;
  origin: string | null;
  ingredients: string | null;
  usage: string | null;
  confirmedClaims: string[];
  priceFrom: number | null;
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  updatedAt: string;
  category: { id: string; name: string };
  brand: { id: string; name: string } | null;
  images: { id: string; url: string; alt: string | null; sortOrder: number }[];
  attributes: { id: string; name: string; value: string }[];
  variants: Variant[];
}

export interface MediaAsset {
  id: string;
  key: string;
  url: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  createdAt: string;
}

export interface StockRow {
  id: string;
  sku: string;
  name: string;
  unit: string;
  stockOnHand: number;
  stockReserved: number;
  available: number;
  lowStockThreshold: number;
  allowBackorder: boolean;
  product: { id: string; name: string };
}

export interface InventoryMovement {
  id: string;
  variantId: string;
  type: 'RECEIPT' | 'ADJUSTMENT' | 'RESERVE' | 'RELEASE' | 'SHIP';
  onHandDelta: number;
  reservedDelta: number;
  reason: string | null;
  refType: string | null;
  refId: string | null;
  staffId: string | null;
  createdAt: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  note: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: { supplyItems: number };
  supplyItems?: SupplyItem[];
}

// ───── Sales ─────
export interface LineSnapshot {
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Payment {
  id: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  paidAt: string;
  recordedById: string | null;
}

export interface CustomerRef {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  companyName: string | null;
}

export interface OrderListItem {
  id: string;
  code: string;
  source: 'DIRECT' | 'RFQ' | 'ADMIN';
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  purchaseType: PurchaseType;
  /** The customer says the amount still due has been transferred; staff check the bank statement. */
  transferReportedAt: string | null;
  fullName: string;
  phone: string;
  companyName: string | null;
  province: string;
  total: number;
  paidAmount: number;
  createdAt: string;
  _count?: { items: number };
}

export interface Order extends OrderListItem {
  customerId: string | null;
  email: string | null;
  taxCode: string | null;
  address: string;
  ward: string | null;
  district: string | null;
  note: string | null;
  internalNote: string | null;
  subtotal: number;
  shippingFee: number;
  discount: number;
  carrier: string | null;
  trackingCode: string | null;
  cancelReason: string | null;
  confirmedAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  items: LineSnapshot[];
  payments: Payment[];
  customer: CustomerRef | null;
  rfq: { id: string; code: string } | null;
  quote: { id: string; code: string } | null;
  history: StatusHistory[];
}

export interface RfqListItem {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  status: RfqStatus;
  createdAt: string;
  assignedTo: { fullName: string } | null;
  _count?: { items: number };
}

export interface Quote {
  id: string;
  code: string;
  rfqId: string;
  status: QuoteStatus;
  validUntil: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  note: string | null;
  terms: string | null;
  acceptToken: string;
  sentAt: string | null;
  respondedAt: string | null;
  createdAt: string;
  items: LineSnapshot[];
  link?: string;
}

export interface Rfq extends Omit<RfqListItem, 'assignedTo'> {
  assignedTo: { id: string; fullName: string } | null;
  customerId: string | null;
  taxCode: string | null;
  note: string | null;
  internalNote: string | null;
  assignedToId: string | null;
  items: { id: string; variantId: string; productName: string; variantName: string; sku: string; qty: number; note: string | null }[];
  quotes: Quote[];
  orders: { id: string; code: string; status: OrderStatus; total: number }[];
  customer: CustomerRef | null;
  history: StatusHistory[];
}

export interface QuoteSuggestionLine {
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  qty: number;
  listUnitPrice: number | null;
}

export interface Customer {
  id: string;
  type: 'LEAD' | 'CUSTOMER';
  fullName: string;
  phone: string;
  email: string | null;
  companyName: string | null;
  taxCode: string | null;
  address: string | null;
  ward: string | null;
  district: string | null;
  province: string | null;
  source: string | null;
  tags: string[];
  internalNote: string | null;
  isActive: boolean;
  hasAccount: boolean;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  _count?: { orders: number; rfqs: number };
}

export interface CustomerDetail extends Customer {
  orders: { id: string; code: string; status: OrderStatus; paymentStatus: PaymentStatus; total: number; createdAt: string }[];
  rfqs: { id: string; code: string; status: RfqStatus; createdAt: string }[];
  stats: { orderCount: number; totalValue: number };
}

// ───── System ─────
export interface Role {
  id: string;
  code: string;
  name: string;
  permissions: string[];
  isSystem: boolean;
  _count?: { staff: number };
}

export interface Staff {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  /** Set while the account is temporarily locked after repeated failed logins. */
  lockedUntil: string | null;
  createdAt: string;
  role: { id: string; code: string; name: string; permissions: string[] };
}

export interface AuditLog {
  id: string;
  actorType: 'STAFF' | 'CUSTOMER' | 'SYSTEM';
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

// ───── CMS ─────
export type ContentStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  status: ContentStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
}

export interface CmsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content?: string;
  coverUrl: string | null;
  topic: PostTopic | null;
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
}

// ───── Marketing ─────
export interface BrandVoice {
  id: string;
  name: string;
  tone: string;
  audience: string;
  rules: string | null;
  bannedPhrases: string[];
  updatedAt: string;
}

export interface AiGeneration {
  id: string;
  kind: 'PRODUCT_DESCRIPTION' | 'SOCIAL_CAPTION';
  provider: string;
  model: string;
  prompt: string;
  input: unknown;
  output: string;
  tokensIn: number | null;
  tokensOut: number | null;
  productId: string | null;
  createdAt: string;
  createdBy: { fullName: string } | null;
  product: { name: string } | null;
}

export interface ProductCopyResult {
  generationId: string;
  data: { shortDescription: string; descriptionHtml: string; seoTitle: string; seoDescription: string };
  warnings: string[];
}

export interface SocialAccount {
  id: string;
  channel: SocialChannel;
  externalId: string;
  name: string;
  tokenExpiresAt: string | null;
  autoPublish: boolean;
  isActive: boolean;
  createdAt: string;
  connectedBy: { fullName: string } | null;
  _count?: { posts: number };
}

export interface SocialMetrics {
  reach?: number;
  reactions?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  leads?: number;
  source?: string;
}

export interface SocialPost {
  id: string;
  socialAccountId: string;
  productId: string | null;
  status: SocialPostStatus;
  caption: string;
  hashtags: string[];
  mediaUrls: string[];
  link: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  externalPostId: string | null;
  externalUrl: string | null;
  error: string | null;
  attempts: number;
  metrics: SocialMetrics | null;
  metricsUpdatedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  socialAccount: { id: string; channel: SocialChannel; name: string; autoPublish: boolean };
  product: { id: string; name: string; slug: string } | null;
  createdBy: { id: string; fullName: string } | null;
  approvedBy: { id: string; fullName: string } | null;
  history?: StatusHistory[];
}

// ───── Dashboard ─────
export interface DashboardOverview {
  publishedProducts: number;
  newRfqs: number;
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  newCustomers30d: number;
  revenueThisMonth: number;
  ordersThisMonth: number;
  lowStockVariants: number;
  recentOrders: { id: string; code: string; fullName: string; companyName: string | null; status: OrderStatus; paymentStatus: PaymentStatus; total: number; createdAt: string }[];
  recentRfqs: { id: string; code: string; fullName: string; companyName: string | null; status: RfqStatus; createdAt: string }[];
  topProducts: TopProduct[];
}

export interface TopProduct {
  sku: string;
  productName: string;
  qty: number;
  revenue: number;
}

export interface SalesReport {
  from: string;
  to: string;
  totals: { orders: number; revenue: number };
  series: { day: string; orders: number; revenue: number }[];
  topProducts: TopProduct[];
  rfqFunnel: Partial<Record<RfqStatus, number>>;
}

// ───── Ads (Meta) ─────
export interface AdAccount {
  id: string;
  name: string;
  externalId: string;
  pageId: string;
  currency: string;
  dailyBudgetCap: number;
  isActive: boolean;
  connectedById: string | null;
  connectedBy?: { fullName: string } | null;
  createdAt: string;
  updatedAt: string;
  /** Number of ACTIVE campaigns. */
  _count?: { campaigns: number };
  /** Summed daily budget of ACTIVE campaigns, and what is left under the cap (VND/day). */
  runningDailyBudget?: number;
  remainingDailyBudget?: number;
}

export interface AdTargeting {
  ageMin: number;
  ageMax: number;
  genders: 'ALL' | 'MALE' | 'FEMALE';
  interests: string[];
}

export interface AdMetrics {
  impressions?: number;
  reach?: number;
  clicks?: number;
  spend?: number;
  ctr?: number;
  cpc?: number;
}

export interface AdCampaign {
  id: string;
  /** Present on the detail endpoint. */
  history?: StatusHistory[];
  name: string;
  adAccountId: string;
  adAccount: { id: string; name: string; externalId: string; dailyBudgetCap: number; isActive: boolean };
  productId: string | null;
  product: { id: string; name: string; slug: string } | null;
  objective: AdObjective;
  status: AdCampaignStatus;
  dailyBudget: number;
  startAt: string;
  endAt: string;
  targeting: AdTargeting;
  primaryText: string;
  headline: string;
  description: string | null;
  callToAction: AdCallToAction;
  imageUrl: string | null;
  link: string;
  aiRationale: string | null;
  aiGenerationId: string | null;
  aiGeneration?: { id: string; provider: string; model: string; createdAt: string } | null;
  externalCampaignId: string | null;
  externalAdSetId: string | null;
  externalAdId: string | null;
  metrics: AdMetrics | null;
  metricsUpdatedAt: string | null;
  error: string | null;
  launchedAt: string | null;
  createdBy: { id: string; fullName: string } | null;
  approvedBy: { id: string; fullName: string } | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ───── Goods receipts ─────
interface Person {
  id: string;
  fullName: string;
}

export interface ReceiptVariantOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  product: { name: string };
}

export interface GoodsReceiptListItem {
  id: string;
  code: string;
  status: GoodsReceiptStatus;
  referenceNo: string | null;
  arrivalDate: string;
  totalQty: number;
  totalCost: number;
  submittedAt: string | null;
  createdAt: string;
  supplier: { id: string; name: string } | null;
  createdBy: Person;
  _count: { items: number; messages: number };
}

export interface GoodsReceiptLine {
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  lotNumber: string;
  manufactureDate: string | null;
  expiryDate: string | null;
  qty: number;
  unitCost: number;
  lineTotal: number;
  note: string | null;
}

export interface GoodsReceiptMessage {
  id: string;
  /** Set when the entry moved the receipt to a new status. */
  status: GoodsReceiptStatus | null;
  body: string | null;
  createdAt: string;
  author: Person;
}

export interface GoodsReceipt extends Omit<GoodsReceiptListItem, '_count'> {
  note: string | null;
  reviewedAt: string | null;
  reviewedBy: Person | null;
  items: GoodsReceiptLine[];
  messages: GoodsReceiptMessage[];
}

export interface GoodsReceiptSummary {
  counts: Partial<Record<GoodsReceiptStatus, number>>;
  approvedQty: number;
  approvedCost: number;
  series: { month: string; qty: number; cost: number }[];
  recentFeedback: (GoodsReceiptMessage & { receipt: { id: string; code: string; status: GoodsReceiptStatus } })[];
  expiringLots: (Pick<GoodsReceiptLine, 'id' | 'productName' | 'variantName' | 'sku' | 'lotNumber' | 'expiryDate' | 'qty'> & { receiptId: string })[];
}
