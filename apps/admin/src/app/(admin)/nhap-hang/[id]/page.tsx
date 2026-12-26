'use client';
import { useParams } from 'next/navigation';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ReceiptDetail } from '@/components/goods-receipts/receipt-detail';

export default function MyReceiptPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequirePerm perm={Permission.ReceiptRead}>
      <ReceiptDetail id={id} back="/nhap-hang" />
    </RequirePerm>
  );
}
