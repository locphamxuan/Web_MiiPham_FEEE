import {
  AD_CAMPAIGN_STATUS_LABEL, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, PRODUCT_STATUS_LABEL, QUOTE_STATUS_LABEL, RFQ_STATUS_LABEL, SOCIAL_POST_STATUS_LABEL,
} from '@b2b/shared';
import { cn } from '@/lib/format';

export type Tone = 'gray' | 'pink' | 'green' | 'yellow' | 'red' | 'blue' | 'purple' | 'orange';
const tones: Record<Tone, string> = {
  gray: 'bg-gray-100 text-gray-700 ring-gray-200',
  pink: 'bg-brand-50 text-brand-700 ring-brand-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  yellow: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  purple: 'bg-violet-50 text-violet-700 ring-violet-200',
  orange: 'bg-orange-50 text-orange-700 ring-orange-200',
};

export function Badge({ tone = 'gray', className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset', tones[tone], className)}>{children}</span>;
}

type Kind = 'order' | 'payment' | 'rfq' | 'quote' | 'product' | 'social' | 'content' | 'ad';

const LABELS: Record<Kind, Record<string, string>> = {
  order: ORDER_STATUS_LABEL,
  payment: PAYMENT_STATUS_LABEL,
  rfq: RFQ_STATUS_LABEL,
  quote: QUOTE_STATUS_LABEL,
  product: PRODUCT_STATUS_LABEL,
  social: SOCIAL_POST_STATUS_LABEL,
  content: { DRAFT: 'Nháp', PUBLISHED: 'Đã xuất bản', ARCHIVED: 'Lưu trữ' },
  ad: AD_CAMPAIGN_STATUS_LABEL,
};

const TONES: Record<string, Tone> = {
  // order
  PENDING_CONFIRMATION: 'yellow', CONFIRMED: 'blue', PREPARING: 'purple', SHIPPED: 'orange', COMPLETED: 'green', CANCELLED: 'gray',
  // payment
  UNPAID: 'red', PARTIALLY_PAID: 'yellow', PAID: 'green',
  // rfq
  NEW: 'pink', REVIEWING: 'yellow', QUOTED: 'blue', CUSTOMER_CONFIRMED: 'purple', CONVERTED_TO_ORDER: 'green', CLOSED: 'gray',
  // quote
  SENT: 'blue', ACCEPTED: 'green', EXPIRED: 'gray',
  // product/content/social
  DRAFT: 'gray', PUBLISHED: 'green', ARCHIVED: 'gray', AI_GENERATED: 'purple', IN_REVIEW: 'yellow', APPROVED: 'blue', SCHEDULED: 'orange', FAILED: 'red', REJECTED: 'red',
};

/** Per-kind overrides where a shared status name needs a different colour. */
const KIND_TONES: Partial<Record<Kind, Record<string, Tone>>> = {
  ad: { ACTIVE: 'green', PAUSED: 'orange', COMPLETED: 'gray' },
};

export const statusLabel = (kind: Kind, status: string) => LABELS[kind][status] ?? status;

export function StatusBadge({ kind, status, className }: { kind: Kind; status: string; className?: string }) {
  return (
    <Badge tone={KIND_TONES[kind]?.[status] ?? TONES[status] ?? 'gray'} className={className}>
      {statusLabel(kind, status)}
    </Badge>
  );
}
