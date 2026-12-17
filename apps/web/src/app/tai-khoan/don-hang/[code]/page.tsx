import type { Metadata } from 'next';
import { TokenDetail } from '@/components/account/TokenDetail';

export const metadata: Metadata = { title: 'Chi tiết đơn hàng' };

export default async function MyOrderDetailPage({ params, searchParams }: Readonly<{ params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  return <TokenDetail kind="order" code={code} token={typeof sp.t === 'string' ? sp.t : ''} />;
}
