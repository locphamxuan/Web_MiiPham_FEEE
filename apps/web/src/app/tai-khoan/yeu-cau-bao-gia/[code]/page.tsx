import type { Metadata } from 'next';
import { TokenDetail } from '@/components/account/TokenDetail';

export const metadata: Metadata = { title: 'Chi tiết yêu cầu báo giá' };

export default async function MyRfqDetailPage({ params, searchParams }: Readonly<{ params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }>) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  return <TokenDetail kind="rfq" code={code} token={typeof sp.t === 'string' ? sp.t : ''} />;
}
