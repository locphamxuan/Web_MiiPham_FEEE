'use client';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { canTransition, GOODS_RECEIPT_TRANSITIONS, GoodsReceiptStatus, Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ReceiptForm } from '@/components/goods-receipts/receipt-form';
import { Alert, LoadingBlock, PageHeader } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { RECEIPTS_KEY } from '@/lib/goods-receipts';
import type { GoodsReceipt } from '@/lib/types';

function EditReceipt({ id }: Readonly<{ id: string }>) {
  // Always start from fresh data, and never refetch while typing.
  const { data, error, isFetchedAfterMount } = useQuery({ queryKey: [...RECEIPTS_KEY, 'edit', id], queryFn: () => api<GoodsReceipt>(`/admin/goods-receipts/${id}`), refetchOnMount: 'always' });
  if (error) return <Alert tone="error">{errorMessage(error)}</Alert>;
  if (!data || !isFetchedAfterMount) return <LoadingBlock />;
  return (
    <>
      <PageHeader back={`/nhap-hang/${id}`} title={`Sửa phiếu ${data.code}`} />
      {canTransition(GOODS_RECEIPT_TRANSITIONS, data.status, GoodsReceiptStatus.Submitted) ? <ReceiptForm receipt={data} /> : <Alert tone="warning">Phiếu này đã gửi hoặc đã xử lý nên không sửa được nữa.</Alert>}
    </>
  );
}

export default function EditReceiptPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequirePerm perm={Permission.ReceiptWrite}>
      <EditReceipt id={id} />
    </RequirePerm>
  );
}
