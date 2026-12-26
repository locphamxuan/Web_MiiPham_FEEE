'use client';
import { CheckCircle2, PencilLine, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { GoodsReceiptDecision } from '@b2b/shared';
import { Button, Card, CardBody, CardHeader, ConfirmDialog, Field, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import { RECEIPT_VIEWS } from '@/lib/goods-receipts';
import { useMut } from '@/lib/hooks';
import type { GoodsReceipt } from '@/lib/types';

const DONE: Record<GoodsReceiptDecision['status'], string> = {
  APPROVED: 'Đã duyệt và cộng hàng vào tồn kho',
  CHANGES_REQUESTED: 'Đã gửi yêu cầu chỉnh sửa',
  REJECTED: 'Đã từ chối lô hàng',
};

/** Reviewer's decision on a submitted batch. Feedback is required unless the batch is approved. */
export function ReviewPanel({ receipt }: Readonly<{ receipt: GoodsReceipt }>) {
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const decide = useMut((d: GoodsReceiptDecision) => api(`/admin/goods-receipts/${receipt.id}/decision`, { method: 'POST', body: d }), {
    success: (_, d) => DONE[d.status],
    invalidate: [...RECEIPT_VIEWS.all, ['inventory'], ['dashboard']],
    onError: () => setConfirming(null),
  });
  const text = note.trim();
  const needsNote = text.length < 3;
  const send = (status: GoodsReceiptDecision['status']) => decide.mutate({ status, note: text || undefined });

  return (
    <Card className="animate-rise border-gold-400 shadow-lg shadow-brand-900/5">
      <CardHeader title="Duyệt lô hàng" description={`${receipt.createdBy.fullName} đang chờ phản hồi của bạn`} />
      <CardBody className="space-y-3">
        <Field label="Phản hồi cho người nhập hàng" htmlFor="feedback" hint="Bắt buộc khi yêu cầu sửa hoặc từ chối">
          <Textarea id="feedback" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Lô A12 thiếu 5 hộp so với hoá đơn, kiểm lại giúp…" />
        </Field>
        <Button className="sheen w-full" disabled={decide.isPending} onClick={() => setConfirming('APPROVED')}>
          <CheckCircle2 className="h-4 w-4" /> Duyệt & nhập kho
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={needsNote || decide.isPending} onClick={() => send('CHANGES_REQUESTED')}>
            <PencilLine className="h-4 w-4" /> Yêu cầu sửa
          </Button>
          <Button variant="outline" className="text-red-600" disabled={needsNote || decide.isPending} onClick={() => setConfirming('REJECTED')}>
            <XCircle className="h-4 w-4" /> Từ chối
          </Button>
        </div>
      </CardBody>
      <ConfirmDialog
        open={confirming === 'APPROVED'}
        onClose={() => setConfirming(null)}
        onConfirm={() => send('APPROVED')}
        loading={decide.isPending}
        title={`Duyệt phiếu ${receipt.code}?`}
        message={`${formatNumber(receipt.totalQty)} sản phẩm thuộc ${receipt.items.length} lô sẽ được cộng ngay vào tồn kho. Phiếu đã duyệt không sửa được nữa.`}
        confirmText="Duyệt & nhập kho"
      />
      <ConfirmDialog
        open={confirming === 'REJECTED'}
        onClose={() => setConfirming(null)}
        onConfirm={() => send('REJECTED')}
        loading={decide.isPending}
        danger
        title={`Từ chối phiếu ${receipt.code}?`}
        message="Phiếu bị từ chối sẽ đóng lại, người nhập hàng phải tạo phiếu mới. Nếu chỉ cần chỉnh lại, hãy dùng “Yêu cầu sửa”."
        confirmText="Từ chối"
      />
    </Card>
  );
}
