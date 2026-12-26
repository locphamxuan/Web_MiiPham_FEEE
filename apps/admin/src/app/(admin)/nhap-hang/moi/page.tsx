'use client';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ReceiptForm } from '@/components/goods-receipts/receipt-form';
import { PageHeader } from '@/components/ui';

export default function NewReceiptPage() {
  return (
    <RequirePerm perm={Permission.ReceiptWrite}>
      <PageHeader back="/nhap-hang" title="Khai báo lô hàng mới" description="Điền các lô sản phẩm vừa nhập rồi gửi quản lý duyệt" />
      <ReceiptForm />
    </RequirePerm>
  );
}
