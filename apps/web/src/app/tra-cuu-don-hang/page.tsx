import type { Metadata } from 'next';
import { OrderLookup } from '@/components/order/OrderLookup';

export const metadata: Metadata = {
  title: 'Tra cứu đơn hàng',
  description: 'Tra cứu tình trạng đơn hàng sỉ bằng mã đơn hàng và số điện thoại.',
  alternates: { canonical: '/tra-cuu-don-hang' },
};

export default function LookupPage() {
  return (
    <div className="container-page max-w-5xl pt-8">
      <OrderLookup />
    </div>
  );
}
