import { Check, CircleAlert, X } from 'lucide-react';
import { GoodsReceiptStatus } from '@b2b/shared';
import { cn } from '@/lib/format';

const STEPS = ['Khai báo lô', 'Quản lý xem xét', 'Nhập kho'];
/** Steps completed at each status. */
const DONE: Record<GoodsReceiptStatus, number> = { DRAFT: 0, CHANGES_REQUESTED: 0, SUBMITTED: 1, REJECTED: 1, APPROVED: 3 };

function StepIcon({ index, status }: Readonly<{ index: number; status: GoodsReceiptStatus }>) {
  const done = DONE[status];
  if (index < done) return <Check className="h-4 w-4" />;
  if (index === done && status === GoodsReceiptStatus.Rejected) return <X className="h-4 w-4" />;
  if (index === done && status === GoodsReceiptStatus.ChangesRequested) return <CircleAlert className="h-4 w-4" />;
  return <>{index + 1}</>;
}

/** Progress of a batch from declaration to stock. */
export function ReceiptSteps({ status }: Readonly<{ status: GoodsReceiptStatus }>) {
  const done = DONE[status];
  const rejected = status === GoodsReceiptStatus.Rejected;
  return (
    <ol className="mb-5 flex items-center" aria-label="Tiến độ">
      {STEPS.map((label, i) => {
        const current = i === done;
        return (
          <li key={label} aria-current={current ? 'step' : undefined} className={cn('flex items-center', i > 0 && 'flex-1')}>
            {i > 0 && (
              <span className="mx-2 h-0.5 flex-1 overflow-hidden rounded-full bg-line sm:mx-3" aria-hidden>
                {i <= done && <span className="block h-full origin-left animate-grow-x rounded-full bg-brand-500" />}
              </span>
            )}
            <span
              className={cn(
                'grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold transition-colors duration-500',
                i < done && 'border-brand-600 bg-brand-600 text-white',
                current && (rejected ? 'border-red-500 text-red-600' : 'animate-halo border-brand-500 text-brand-700'),
                i > done && 'border-line text-muted',
              )}
            >
              <StepIcon index={i} status={status} />
            </span>
            <span className={cn('ml-2 hidden text-xs sm:inline', i <= done ? 'font-medium' : 'text-muted')}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
