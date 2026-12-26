'use client';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Send, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { canTransition, GOODS_RECEIPT_TRANSITIONS, GoodsReceiptStatus, Permission } from '@b2b/shared';
import { Alert, Button, Card, CardBody, CardHeader, ConfirmDialog, DataTable, DescriptionList, LinkButton, LoadingBlock, PageHeader, StatusBadge } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber, formatVnd } from '@/lib/format';
import { expiryClass, RECEIPT_VIEWS, RECEIPTS_KEY, RECEIPTS_REFRESH_MS } from '@/lib/goods-receipts';
import { useMut } from '@/lib/hooks';
import type { GoodsReceipt, GoodsReceiptLine } from '@/lib/types';
import { FeedbackThread } from './feedback-thread';
import { ReceiptSteps } from './receipt-steps';
import { ReviewPanel } from './review-panel';

const right = { className: 'text-right tabular-nums', headerClassName: 'text-right' };

function useReceipt(id: string) {
  return useQuery({ queryKey: [...RECEIPTS_KEY, 'detail', id], queryFn: () => api<GoodsReceipt>(`/admin/goods-receipts/${id}`), refetchInterval: RECEIPTS_REFRESH_MS });
}

function LotsTable({ items }: Readonly<{ items: GoodsReceiptLine[] }>) {
  return (
    <DataTable
      rows={items}
      rowKey={(i) => i.id}
      columns={[
        {
          key: 'p',
          header: 'Sản phẩm',
          render: (i) => (
            <div className="max-w-72">
              <p className="truncate font-medium">{i.productName}</p>
              <p className="truncate text-xs text-muted">
                {i.sku} · {i.variantName}
              </p>
              {i.note && <p className="mt-0.5 text-xs whitespace-normal text-ink/70 italic">{i.note}</p>}
            </div>
          ),
        },
        { key: 'lot', header: 'Số lô', render: (i) => <span className="font-medium">{i.lotNumber}</span> },
        { key: 'mfg', header: 'NSX', render: (i) => formatDate(i.manufactureDate) },
        { key: 'exp', header: 'HSD', render: (i) => <span className={expiryClass(i.expiryDate)}>{formatDate(i.expiryDate)}</span> },
        { key: 'qty', header: 'Số lượng', render: (i) => formatNumber(i.qty), ...right },
        { key: 'cost', header: 'Giá nhập', render: (i) => formatVnd(i.unitCost), ...right },
        { key: 'total', header: 'Thành tiền', render: (i) => <span className="font-medium">{formatVnd(i.lineTotal)}</span>, ...right },
      ]}
    />
  );
}

/** Actions of the person who declared the batch, while it can still be changed. */
function OwnerActions({ receipt }: Readonly<{ receipt: GoodsReceipt }>) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const path = `/admin/goods-receipts/${receipt.id}`;
  const submit = useMut(() => api(`${path}/submit`, { method: 'POST' }), { success: 'Đã gửi cho quản lý duyệt', invalidate: RECEIPT_VIEWS.all });
  const remove = useMut(() => api(path, { method: 'DELETE' }), { success: 'Đã xoá phiếu nháp', invalidate: RECEIPT_VIEWS.lists, onSuccess: () => router.replace('/nhap-hang') });
  if (!canTransition(GOODS_RECEIPT_TRANSITIONS, receipt.status, GoodsReceiptStatus.Submitted)) return null;
  return (
    <>
      {receipt.status === GoodsReceiptStatus.Draft && (
        <Button variant="ghost" onClick={() => setDeleting(true)}>
          <Trash2 className="h-4 w-4" /> Xoá nháp
        </Button>
      )}
      <LinkButton variant="outline" href={`/nhap-hang/${receipt.id}/sua`}>
        <Pencil className="h-4 w-4" /> Sửa lô
      </LinkButton>
      <Button className="sheen" loading={submit.isPending} onClick={() => submit.mutate()}>
        <Send className="h-4 w-4" /> Gửi duyệt
      </Button>
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={() => remove.mutate()} loading={remove.isPending} danger title={`Xoá phiếu ${receipt.code}?`} confirmText="Xoá" />
    </>
  );
}

export function ReceiptDetail({ id, back }: Readonly<{ id: string; back: string }>) {
  const { me, can } = useAuth();
  const { data: r, error } = useReceipt(id);
  if (error) return <Alert tone="error">{errorMessage(error)}</Alert>;
  if (!r) return <LoadingBlock />;
  const reviewing = can(Permission.ReceiptApprove, Permission.CostView) && r.status === GoodsReceiptStatus.Submitted;
  const lastNote = r.messages.findLast((m) => m.status === GoodsReceiptStatus.ChangesRequested);

  return (
    <>
      <PageHeader
        back={back}
        title={r.code}
        badge={<StatusBadge kind="receipt" status={r.status} />}
        description={`${r.createdBy.fullName} khai báo lúc ${formatDate(r.createdAt, true)}`}
        actions={r.createdBy.id === me.id && <OwnerActions receipt={r} />}
      />
      <ReceiptSteps status={r.status} />
      {r.status === GoodsReceiptStatus.ChangesRequested && lastNote && (
        <Alert tone="warning" title={`${lastNote.author.fullName} yêu cầu chỉnh sửa`} className="mb-5 animate-rise">
          {lastNote.body}
        </Alert>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader title="Sản phẩm trong lô" description={`${r.items.length} lô · ${formatNumber(r.totalQty)} sản phẩm`} actions={<span className="text-lg font-semibold text-brand-700 tabular-nums">{formatVnd(r.totalCost)}</span>} />
            <LotsTable items={r.items} />
          </Card>
          <Card>
            <CardHeader title="Thông tin phiếu" />
            <CardBody>
              <DescriptionList
                items={[
                  ['Nhà cung cấp', r.supplier?.name],
                  ['Số hoá đơn / phiếu giao', r.referenceNo],
                  ['Ngày hàng về', formatDate(r.arrivalDate)],
                  ['Gửi duyệt lúc', formatDate(r.submittedAt, true)],
                  ['Người xem xét', r.reviewedBy ? `${r.reviewedBy.fullName} · ${formatDate(r.reviewedAt, true)}` : undefined],
                  ['Ghi chú', r.note],
                ]}
              />
            </CardBody>
          </Card>
        </div>
        <div className="space-y-5">
          {reviewing && <ReviewPanel receipt={r} />}
          <FeedbackThread receipt={r} />
        </div>
      </div>
    </>
  );
}
