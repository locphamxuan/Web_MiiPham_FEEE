'use client';
import { useParams } from 'next/navigation';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ReceiptDetail } from '@/components/goods-receipts/receipt-detail';

export default function ReviewReceiptPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequirePerm perm={[Permission.ReceiptApprove, Permission.CostView]}>
      <ReceiptDetail id={id} back="/duyet-nhap-hang" />
    </RequirePerm>
  );
}
