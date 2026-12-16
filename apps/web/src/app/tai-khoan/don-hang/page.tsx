import type { Metadata } from 'next';
import { MyOrders } from '@/components/account/MyOrders';

export const metadata: Metadata = { title: 'Đơn hàng của tôi' };

export default function MyOrdersPage() {
  return <MyOrders />;
}
