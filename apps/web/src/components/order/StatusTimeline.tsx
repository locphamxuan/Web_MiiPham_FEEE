import { Check, X } from 'lucide-react';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@b2b/shared';
import type { Order } from '@/lib/types';
import { formatDate, cn } from '@/lib/format';

const FLOW: OrderStatus[] = ['PENDING_CONFIRMATION', 'CONFIRMED', 'PREPARING', 'SHIPPED', 'COMPLETED'];

/** Order progress built from the public status + milestone timestamps (no internal history is exposed). */
export function StatusTimeline({ order, cancelledLabel }: Readonly<{ order: Order; cancelledLabel: string }>) {
  const at: Partial<Record<OrderStatus, string | null>> = {
    PENDING_CONFIRMATION: order.createdAt,
    CONFIRMED: order.confirmedAt,
    SHIPPED: order.shippedAt,
    COMPLETED: order.completedAt,
  };
  if (order.status === 'CANCELLED') {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-stone-500 text-white">
          <X className="size-4" aria-hidden />
        </span>
        <div className="text-sm">
          <p className="font-semibold text-ink">{cancelledLabel}</p>
          <p className="text-muted">{formatDate(order.cancelledAt, true)}</p>
          {order.cancelReason && <p className="mt-1 text-ink/80">{order.cancelReason}</p>}
        </div>
      </div>
    );
  }
  const current = FLOW.indexOf(order.status);
  return (
    <ol className="relative grid gap-0 sm:grid-cols-5">
      {FLOW.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s} className="relative flex gap-3 pb-6 last:pb-0 sm:flex-col sm:items-center sm:pb-0 sm:text-center" aria-current={i === current ? 'step' : undefined}>
            {i < FLOW.length - 1 && (
              <span className={cn('absolute left-4 top-8 h-[calc(100%-2rem)] w-0.5 sm:left-[calc(50%+1rem)] sm:top-4 sm:h-0.5 sm:w-[calc(100%-2rem)]', i < current ? 'bg-brand-500' : 'bg-line')} aria-hidden />
            )}
            <span className={cn('relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ring-4 ring-white', done ? 'bg-brand-600 text-white' : 'bg-brand-50 text-muted')}>
              {done ? <Check className="size-4" aria-hidden /> : i + 1}
            </span>
            <div className="text-sm sm:mt-2">
              <p className={cn('font-medium', done ? 'text-ink' : 'text-muted')}>{ORDER_STATUS_LABEL[s]}</p>
              {at[s] && <p className="text-xs text-muted">{formatDate(at[s], true)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
