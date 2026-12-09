import type { Metadata } from 'next';
import { MyRfqs } from '@/components/account/MyRfqs';

export const metadata: Metadata = { title: 'Yêu cầu báo giá' };

export default function MyRfqsPage() {
  return <MyRfqs />;
}
