'use client';
import { CalendarClock, Clock, MessageSquareText, PackageCheck, PackagePlus, PencilLine, Wallet } from 'lucide-react';
import Link from 'next/link';
import { Permission } from '@b2b/shared';
import { Aurora } from '@b2b/ui';
import { CountBarChart } from '@/components/charts';
import { RequirePerm } from '@/components/forbidden';
import { ReceiptBrowser } from '@/components/goods-receipts/receipt-browser';
import { Kpi } from '@/components/kpi';
import { Card, CardBody, CardHeader, EmptyState, LinkButton, LoadingBlock } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { cn, formatDate, formatNumber, formatVnd } from '@/lib/format';
import { expiryClass, useReceiptSummary } from '@/lib/goods-receipts';
import type { GoodsReceiptSummary } from '@/lib/types';

const monthLabel = (month: string) => `T${Number(month.slice(5))}/${month.slice(2, 4)}`;

function Hero({ name, needsWork }: Readonly<{ name: string; needsWork: number }>) {
  return (
    <section className="relative isolate mb-5 overflow-hidden rounded-2xl bg-brand-900 px-6 py-8 text-white sm:px-8">
      <Aurora />
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm text-brand-100">Xin chào, {name}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Khu vực nhập hàng</h1>
          <p className="mt-2 max-w-lg text-sm text-brand-100">
            {needsWork > 0 ? `Có ${needsWork} phiếu quản lý yêu cầu chỉnh sửa – xem phản hồi bên dưới và gửi lại.` : 'Khai báo lô sản phẩm vừa về, quản lý sẽ xem và phản hồi ngay tại đây.'}
          </p>
        </div>
        <LinkButton href="/nhap-hang/moi" variant="light" className="sheen">
          <PackagePlus className="h-4 w-4" /> Khai báo lô mới
        </LinkButton>
      </div>
    </section>
  );
}

function FeedbackCard({ items }: Readonly<{ items: GoodsReceiptSummary['recentFeedback'] }>) {
  return (
    <Card>
      <CardHeader title="Phản hồi mới nhất" />
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((m) => (
            <li key={m.id}>
              <Link href={`/nhap-hang/${m.receipt.id}`} className="block px-5 py-3 transition-colors hover:bg-brand-50/60">
                <span className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span className="font-medium text-brand-700">{m.receipt.code}</span>
                  {formatDate(m.createdAt, true)}
                </span>
                <span className="mt-1 line-clamp-2 text-sm">
                  <span className="font-medium">{m.author.fullName}:</span> {m.body}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<MessageSquareText />} title="Chưa có phản hồi" />
      )}
    </Card>
  );
}

function ExpiringCard({ lots }: Readonly<{ lots: GoodsReceiptSummary['expiringLots'] }>) {
  return (
    <Card>
      <CardHeader title="Lô đã nhập sắp hết hạn" description="Hạn dùng còn dưới 6 tháng" />
      {lots.length ? (
        <ul className="divide-y divide-line">
          {lots.map((l) => (
            <li key={l.id}>
              <Link href={`/nhap-hang/${l.receiptId}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-brand-50/60">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{l.productName}</span>
                  <span className="block truncate text-xs text-muted">
                    Lô {l.lotNumber} · {l.sku} · nhập {formatNumber(l.qty)}
                  </span>
                </span>
                <span className={cn('shrink-0 text-xs', expiryClass(l.expiryDate))}>{formatDate(l.expiryDate)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<CalendarClock />} title="Không có lô nào sắp hết hạn" />
      )}
    </Card>
  );
}

function ImporterDashboard() {
  const { me } = useAuth();
  const { data } = useReceiptSummary();
  if (!data) return <LoadingBlock />;
  const { counts } = data;
  return (
    <>
      <Hero name={me.fullName} needsWork={counts.CHANGES_REQUESTED ?? 0} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi index={0} icon={Clock} label="Đang chờ duyệt" value={counts.SUBMITTED ?? 0} tone="amber" />
        <Kpi index={1} icon={PencilLine} label="Cần chỉnh sửa" value={counts.CHANGES_REQUESTED ?? 0} />
        <Kpi index={2} icon={PackageCheck} label="Sản phẩm đã nhập kho" value={data.approvedQty} hint={`${counts.APPROVED ?? 0} phiếu đã duyệt`} tone="emerald" />
        <Kpi index={3} icon={Wallet} label="Giá trị đã nhập" value={data.approvedCost} format={formatVnd} tone="sky" />
      </div>
      <div className="mb-5 grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader title="Số lượng nhập kho" description="6 tháng gần nhất" />
          <CardBody>
            <CountBarChart data={data.series.map((s) => ({ label: monthLabel(s.month), count: s.qty }))} name="Sản phẩm" height={220} />
          </CardBody>
        </Card>
        <FeedbackCard items={data.recentFeedback} />
        <ExpiringCard lots={data.expiringLots} />
      </div>
      <ReceiptBrowser basePath="/nhap-hang" />
    </>
  );
}

export default function ImporterDashboardPage() {
  return (
    <RequirePerm perm={Permission.ReceiptWrite}>
      <ImporterDashboard />
    </RequirePerm>
  );
}
