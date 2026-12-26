'use client';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ClipboardCheck, ClipboardList, Package, ReceiptText, TrendingUp, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ORDER_STATUS_LABEL, OrderStatus, Permission } from '@b2b/shared';
import { fillSeries, RevenueChart } from '@/components/charts';
import { DateRangeFilter, lastDays, type Range } from '@/components/date-range';
import { RequirePerm } from '@/components/forbidden';
import { Kpi } from '@/components/kpi';
import { Card, CardBody, CardHeader, DataTable, LoadingBlock, PageHeader, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useReceiptSummary } from '@/lib/goods-receipts';
import { dayEndIso, dayStartIso, formatDate, formatNumber, formatVnd } from '@/lib/format';
import { homePath } from '@/lib/nav';
import type { DashboardOverview, SalesReport } from '@/lib/types';

function RevenueBody({ allowed, isLoading, report, range }: Readonly<{ allowed: boolean; isLoading: boolean; report: SalesReport | undefined; range: Range }>) {
  if (!allowed) return <p className="text-sm text-muted">Bạn chưa có quyền xem báo cáo.</p>;
  if (isLoading || !report) return <LoadingBlock className="py-24" />;
  return <RevenueChart data={fillSeries(report.series, range)} />;
}

export default function DashboardPage() {
  const { can } = useAuth();
  const router = useRouter();
  // Roles without this dashboard (e.g. importers) land on their own first page instead.
  const home = homePath(can);
  useEffect(() => {
    if (home !== '/') router.replace(home);
  }, [home, router]);
  const receipts = useReceiptSummary(can(Permission.ReceiptApprove));
  const [range, setRange] = useState(lastDays(30));
  const overview = useQuery({ queryKey: ['dashboard'], queryFn: () => api<DashboardOverview>('/admin/dashboard'), enabled: can(Permission.DashboardView) });
  const sales = useQuery({
    queryKey: ['reports', 'sales', range],
    queryFn: () => api<SalesReport>('/admin/reports/sales', { query: { from: dayStartIso(range.from), to: dayEndIso(range.to) } }),
    enabled: can(Permission.ReportView) && !!range.from && !!range.to,
  });
  const d = overview.data;
  const totalOrders = d ? Object.values(d.ordersByStatus).reduce((a, b) => a + (b ?? 0), 0) : 0;

  if (home !== '/') return <LoadingBlock />;
  return (
    <RequirePerm perm={Permission.DashboardView}>
      <PageHeader title="Bảng điều khiển" description="Tình hình kinh doanh sỉ hôm nay" actions={can(Permission.ReportView) && <DateRangeFilter value={range} onChange={setRange} />} />
      {overview.isLoading || !d ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi wide index={0} icon={TrendingUp} label="Doanh thu tháng này" value={d.revenueThisMonth} format={formatVnd} hint={`${d.ordersThisMonth} đơn đã xác nhận`} tone="emerald" />
            <Kpi index={1} icon={ReceiptText} label="Đơn chờ xác nhận" value={d.ordersByStatus.PENDING_CONFIRMATION ?? 0} href="/don-hang" tone="amber" />
            <Kpi index={2} icon={ClipboardList} label="Yêu cầu báo giá mới" value={d.newRfqs} href="/bao-gia" />
            {receipts.data && <Kpi index={3} icon={ClipboardCheck} label="Lô nhập chờ duyệt" value={receipts.data.counts.SUBMITTED ?? 0} href="/duyet-nhap-hang" tone="amber" />}
            <Kpi index={4} icon={UserPlus} label="Khách mới (30 ngày)" value={d.newCustomers30d} href="/khach-hang" tone="sky" />
            <Kpi index={5} icon={Package} label="Sản phẩm đang bán" value={d.publishedProducts} href="/san-pham" />
            <Kpi index={6} icon={AlertTriangle} label="Biến thể sắp hết" value={d.lowStockVariants} href="/ton-kho" tone="amber" />
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader
                title="Doanh thu theo ngày"
                description={sales.data ? `${formatVnd(sales.data.totals.revenue)} · ${sales.data.totals.orders} đơn trong khoảng đã chọn` : 'Đơn đã xác nhận trở đi'}
              />
              <CardBody>
                <RevenueBody allowed={can(Permission.ReportView)} isLoading={sales.isLoading} report={sales.data} range={range} />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Đơn hàng theo trạng thái" description={`${totalOrders} đơn`} />
              <CardBody className="space-y-3">
                {Object.values(OrderStatus).map((s) => {
                  const n = d.ordersByStatus[s] ?? 0;
                  return (
                    <Link key={s} href="/don-hang" className="block">
                      <div className="mb-1 flex justify-between text-xs">
                        <span>{ORDER_STATUS_LABEL[s]}</span>
                        <span className="font-medium tabular-nums">{n}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-brand-50">
                        <div className="h-full origin-left animate-grow-x rounded-full bg-brand-400" style={{ width: `${totalOrders ? (n / totalOrders) * 100 : 0}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </CardBody>
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card>
              <CardHeader title="Sản phẩm bán chạy" description={can(Permission.ReportView) ? 'Trong khoảng đã chọn' : '30 ngày qua'} />
              <ul className="divide-y divide-line">
                {(sales.data?.topProducts ?? d.topProducts).slice(0, 6).map((p, i) => (
                  <li key={p.sku} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.productName}</span>
                      <span className="text-xs text-muted">
                        {p.sku} · {formatNumber(p.qty)} sp
                      </span>
                    </span>
                    <span className="text-xs font-medium tabular-nums">{formatVnd(p.revenue)}</span>
                  </li>
                ))}
                {!(sales.data?.topProducts ?? d.topProducts).length && <li className="px-5 py-8 text-center text-sm text-muted">Chưa có đơn hàng</li>}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Đơn hàng mới" actions={<Link href="/don-hang" className="text-xs font-medium text-brand-600">Xem tất cả</Link>} />
              <DataTable
                rows={d.recentOrders}
                rowKey={(r) => r.id}
                empty={<p className="px-5 py-8 text-center text-sm text-muted">Chưa có đơn hàng</p>}
                columns={[
                  { key: 'code', header: 'Mã', render: (r) => <Link href={`/don-hang/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.code}</Link> },
                  { key: 'c', header: 'Khách', render: (r) => <span className="block max-w-32 truncate">{r.companyName || r.fullName}</span> },
                  { key: 't', header: 'Tổng', render: (r) => <span className="tabular-nums">{formatVnd(r.total)}</span> },
                  { key: 's', header: 'Trạng thái', render: (r) => <StatusBadge kind="order" status={r.status} /> },
                ]}
              />
            </Card>
            <Card>
              <CardHeader title="Yêu cầu báo giá mới" actions={<Link href="/bao-gia" className="text-xs font-medium text-brand-600">Xem tất cả</Link>} />
              <DataTable
                rows={d.recentRfqs}
                rowKey={(r) => r.id}
                empty={<p className="px-5 py-8 text-center text-sm text-muted">Chưa có yêu cầu</p>}
                columns={[
                  { key: 'code', header: 'Mã', render: (r) => <Link href={`/bao-gia/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.code}</Link> },
                  { key: 'c', header: 'Khách', render: (r) => <span className="block max-w-32 truncate">{r.companyName || r.fullName}</span> },
                  { key: 'd', header: 'Ngày', render: (r) => formatDate(r.createdAt) },
                  { key: 's', header: 'Trạng thái', render: (r) => <StatusBadge kind="rfq" status={r.status} /> },
                ]}
              />
            </Card>
          </div>
        </div>
      )}
    </RequirePerm>
  );
}
