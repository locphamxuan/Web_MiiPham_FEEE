import {
  AD_CAMPAIGN_STATUS_LABEL, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, PRODUCT_STATUS_LABEL, QUOTE_STATUS_LABEL, RFQ_STATUS_LABEL, SOCIAL_POST_STATUS_LABEL,
} from '@b2b/shared';
import { cn } from '@/lib/format';

export type Tone = 'gray' | 'pink' | 'green' | 'yellow' | 'red' | 'blue' | 'purple' | 'orange';
/** Same chip style as the storefront: tinted background, hairline border, coloured dot. */
const tones: Record<Tone, { chip: string; dot: string }> = {
  gray: { chip: 'border-stone-200 bg-stone-50 text-stone-700', dot: 'bg-stone-400' },
  pink: { chip: 'border-brand-200 bg-brand-50 text-brand-800', dot: 'bg-brand-600' },
  green: { chip: 'border-emerald-200 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
  yellow: { chip: 'border-amber-200 bg-amber-50 text-amber-900', dot: 'bg-amber-500' },
  red: { chip: 'border-red-200 bg-red-50 text-red-800', dot: 'bg-red-500' },
  blue: { chip: 'border-sky-200 bg-sky-50 text-sky-800', dot: 'bg-sky-500' },
  purple: { chip: 'border-violet-200 bg-violet-50 text-violet-800', dot: 'bg-violet-500' },
  orange: { chip: 'border-orange-200 bg-orange-50 text-orange-800', dot: 'bg-orange-500' },
};

export function Badge({ tone = 'gray', dot = true, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', tones[tone].chip, className)}>
      {dot && <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', tones[tone].dot)} aria-hidden />}
      {children}
    </span>
  );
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
