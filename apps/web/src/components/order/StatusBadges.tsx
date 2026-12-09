import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, QUOTE_STATUS_LABEL, RFQ_STATUS_LABEL, type OrderStatus, type PaymentStatus, type QuoteStatus, type RfqStatus } from '@b2b/shared';
import { Badge, type BadgeTone } from '@/components/ui/Badge';

const ORDER_TONE: Record<OrderStatus, BadgeTone> = {
  PENDING_CONFIRMATION: 'amber',
  CONFIRMED: 'blue',
  PREPARING: 'violet',
  SHIPPED: 'brand',
  COMPLETED: 'green',
  CANCELLED: 'gray',
};
const PAYMENT_TONE: Record<PaymentStatus, BadgeTone> = { UNPAID: 'amber', PARTIALLY_PAID: 'blue', PAID: 'green' };
const RFQ_TONE: Record<RfqStatus, BadgeTone> = {
  NEW: 'amber',
  REVIEWING: 'blue',
  QUOTED: 'brand',
  CUSTOMER_CONFIRMED: 'violet',
  CONVERTED_TO_ORDER: 'green',
  REJECTED: 'red',
  CLOSED: 'gray',
};
const QUOTE_TONE: Record<QuoteStatus, BadgeTone> = { DRAFT: 'gray', SENT: 'brand', ACCEPTED: 'green', REJECTED: 'red', EXPIRED: 'gray' };

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => <Badge tone={ORDER_TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
export const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => <Badge tone={PAYMENT_TONE[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>;
export const RfqStatusBadge = ({ status }: { status: RfqStatus }) => <Badge tone={RFQ_TONE[status]}>{RFQ_STATUS_LABEL[status]}</Badge>;
export const QuoteStatusBadge = ({ status }: { status: QuoteStatus }) => <Badge tone={QUOTE_TONE[status]}>{QUOTE_STATUS_LABEL[status]}</Badge>;
