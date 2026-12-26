import {
  AD_CAMPAIGN_STATUS_LABEL, GOODS_RECEIPT_STATUS_LABEL, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, PRODUCT_STATUS_LABEL, QUOTE_STATUS_LABEL, RFQ_STATUS_LABEL, SOCIAL_POST_STATUS_LABEL,
} from '@b2b/shared';
import { StatusChip, type ChipTone } from '@b2b/ui';
import { cn } from '@/lib/format';

export type Tone = 'gray' | 'pink' | 'green' | 'yellow' | 'red' | 'blue' | 'purple' | 'orange';
/** Admin tone names on top of the shared chip palette (same look as the storefront). */
const CHIP: Record<Tone, ChipTone> = { gray: 'gray', pink: 'brand', green: 'green', yellow: 'amber', red: 'red', blue: 'blue', purple: 'violet', orange: 'orange' };

export function Badge({ tone = 'gray', dot = true, className, children }: Readonly<{ tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }>) {
  return (
    <StatusChip tone={CHIP[tone]} dot={dot} className={cn('text-[11px]', className)}>
      {children}
    </StatusChip>
  );
}

type Kind = 'order' | 'payment' | 'rfq' | 'quote' | 'product' | 'social' | 'content' | 'ad' | 'receipt';

const LABELS: Record<Kind, Record<string, string>> = {
  order: ORDER_STATUS_LABEL,
  payment: PAYMENT_STATUS_LABEL,
  rfq: RFQ_STATUS_LABEL,
  quote: QUOTE_STATUS_LABEL,
  product: PRODUCT_STATUS_LABEL,
  social: SOCIAL_POST_STATUS_LABEL,
  content: { DRAFT: 'Nháp', PUBLISHED: 'Đã xuất bản', ARCHIVED: 'Lưu trữ' },
  ad: AD_CAMPAIGN_STATUS_LABEL,
  receipt: GOODS_RECEIPT_STATUS_LABEL,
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
  receipt: { SUBMITTED: 'yellow', CHANGES_REQUESTED: 'orange', APPROVED: 'green' },
};

export const statusLabel = (kind: Kind, status: string) => LABELS[kind][status] ?? status;

export function StatusBadge({ kind, status, className }: Readonly<{ kind: Kind; status: string; className?: string }>) {
  return (
    <Badge tone={KIND_TONES[kind]?.[status] ?? TONES[status] ?? 'gray'} className={className}>
      {statusLabel(kind, status)}
    </Badge>
  );
}
