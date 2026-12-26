'use client';
import { GoodsReceiptStatus, Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ReceiptBrowser } from '@/components/goods-receipts/receipt-browser';
import { PageHeader } from '@/components/ui';

export default function ReviewReceiptsPage() {
  return (
    <RequirePerm perm={[Permission.ReceiptApprove, Permission.CostView]}>
      <PageHeader title="Duyệt lô nhập" description="Lô hàng do người nhập hàng khai báo – duyệt để cộng vào tồn kho, hoặc phản hồi để họ chỉnh lại" />
      <ReceiptBrowser basePath="/duyet-nhap-hang" review initialStatus={GoodsReceiptStatus.Submitted} />
    </RequirePerm>
  );
}
