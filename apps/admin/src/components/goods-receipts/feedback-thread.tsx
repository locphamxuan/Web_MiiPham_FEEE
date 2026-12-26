'use client';
import { SendHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, CardBody, CardHeader, StatusBadge, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn, formatDate } from '@/lib/format';
import { RECEIPT_VIEWS } from '@/lib/goods-receipts';
import { useMut } from '@/lib/hooks';
import type { GoodsReceipt, GoodsReceiptMessage } from '@/lib/types';

function Entry({ message: m, mine }: Readonly<{ message: GoodsReceiptMessage; mine: boolean }>) {
  return (
    <li className={cn('flex animate-rise flex-col gap-1', mine ? 'items-end' : 'items-start')}>
      <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
        <span className="font-medium text-ink/80">{mine ? 'Bạn' : m.author.fullName}</span>
        <time dateTime={m.createdAt}>{formatDate(m.createdAt, true)}</time>
        {m.status && <StatusBadge kind="receipt" status={m.status} />}
      </p>
      {m.body && (
        <p className={cn('max-w-[90%] rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-line', mine ? 'rounded-tr-sm bg-brand-600 text-white' : 'rounded-tl-sm bg-brand-50 text-ink')}>
          {m.body}
        </p>
      )}
    </li>
  );
}

/** Conversation between the importer and the reviewer, with status changes inline. */
export function FeedbackThread({ receipt }: Readonly<{ receipt: GoodsReceipt }>) {
  const { me } = useAuth();
  const [text, setText] = useState('');
  const send = useMut((body: string) => api(`/admin/goods-receipts/${receipt.id}/messages`, { method: 'POST', body: { body } }), {
    invalidate: RECEIPT_VIEWS.all,
    onSuccess: () => setText(''),
  });
  const body = text.trim();
  return (
    <Card>
      <CardHeader title="Phản hồi & trao đổi" description="Người nhập hàng và quản lý cùng thấy nội dung này" />
      <CardBody className="space-y-4">
        {receipt.messages.length ? (
          <ol className="space-y-4" aria-live="polite">
            {receipt.messages.map((m) => (
              <Entry key={m.id} message={m} mine={m.author.id === me.id} />
            ))}
          </ol>
        ) : (
          <p className="py-4 text-center text-sm text-muted">Chưa có trao đổi nào.</p>
        )}
        <form
          className="flex items-end gap-2 border-t border-line pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (body) send.mutate(body);
          }}
        >
          <Textarea rows={2} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Nhập nội dung trao đổi…" aria-label="Nội dung trao đổi" />
          <Button type="submit" aria-label="Gửi" disabled={!body} loading={send.isPending}>
            {!send.isPending && <SendHorizontal className="h-4 w-4" />}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
