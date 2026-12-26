'use client';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ORDER_STATUS_LABEL, Permission, RFQ_STATUS_LABEL, RfqStatus } from '@b2b/shared';
import { CountBarChart, fillSeries, RevenueChart } from '@/components/charts';
import { DateRangeFilter, lastDays } from '@/components/date-range';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, CardBody, CardHeader, DataTable, LoadingBlock, PageHeader, Select } from '@/components/ui';
import { api, download, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dayEndIso, dayStartIso, formatNumber, formatVnd } from '@/lib/format';
import type { SalesReport } from '@/lib/types';

const EXPORTS = [
  { kind: 'orders', label: 'Đơn hàng', statuses: ORDER_STATUS_LABEL as Record<string, string> },
  { kind: 'rfqs', label: 'Yêu cầu báo giá', statuses: RFQ_STATUS_LABEL as Record<string, string> },
  { kind: 'customers', label: 'Khách hàng', statuses: null },
  { kind: 'products', label: 'Sản phẩm & bảng giá', statuses: null },
] as const;

function ExportRow({ kind, label, statuses, range }: Readonly<{ kind: string; label: string; statuses: Record<string, string> | null; range: { from: string; to: string } }>) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (format: 'xlsx' | 'csv') => {
    setBusy(format);
    try {
      await download(
        `/admin/exports/${kind}`,
        { format, from: kind === 'products' ? undefined : dayStartIso(range.from), to: kind === 'products' ? undefined : dayEndIso(range.to), status: status || undefined },
        `${kind}.${format}`,
      );
      toast.success(`Đã xuất ${label.toLowerCase()}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
    setBusy(null);
  };
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-3">
      <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
      <div className="min-w-40 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted">{kind === 'products' ? 'Toàn bộ danh mục hiện tại' : 'Theo khoảng ngày tạo đã chọn'}</p>
      </div>
      {statuses && (
        <Select aria-label="Lọc trạng thái" className="h-8 w-44 text-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(statuses).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      )}
      <Button size="sm" variant="outline" loading={busy === 'xlsx'} onClick={() => run('xlsx')}>
        <Download className="h-3.5 w-3.5" /> Excel
      </Button>
      <Button size="sm" variant="ghost" loading={busy === 'csv'} onClick={() => run('csv')}>
        CSV
      </Button>
    </div>
  );
}

export default function ReportsPage() {
  const { can } = useAuth();
  const [range, setRange] = useState(lastDays(30));
  const { data, isLoading } = useQuery({
    queryKey: ['reports', 'sales', range],
    queryFn: () => api<SalesReport>('/admin/reports/sales', { query: { from: dayStartIso(range.from), to: dayEndIso(range.to) } }),
    enabled: !!range.from && !!range.to,
  });
  const series = data ? fillSeries(data.series, range) : [];
  const funnelTotal = data ? Object.values(data.rfqFunnel).reduce((a, b) => a + (b ?? 0), 0) : 0;

  return (
    <RequirePerm perm={Permission.ReportView}>
      <PageHeader title="Báo cáo bán hàng" description="Doanh thu tính trên đơn đã xác nhận (không gồm đơn chờ và đơn huỷ)" actions={<DateRangeFilter value={range} onChange={setRange} />} />
      {isLoading || !data ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ['Doanh thu', formatVnd(data.totals.revenue)],
              ['Số đơn', formatNumber(data.totals.orders)],
              ['Giá trị TB/đơn', formatVnd(data.totals.orders ? Math.round(data.totals.revenue / data.totals.orders) : 0)],
              ['Yêu cầu báo giá', formatNumber(funnelTotal)],
            ].map(([k, v]) => (
              <Card key={k} className="p-4">
                <p className="text-xs text-muted">{k}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{v}</p>
              </Card>
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Doanh thu" />
              <CardBody>
                <RevenueChart data={series} />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Số đơn theo ngày" />
              <CardBody>
                <CountBarChart data={series.map((s) => ({ label: s.label, count: s.orders }))} name="Số đơn" height={260} />
              </CardBody>
            </Card>
          </div>
          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Top 10 sản phẩm theo doanh thu" />
              <DataTable
                rows={data.topProducts}
                rowKey={(r) => r.sku}
                columns={[
                  { key: 'i', header: '#', render: (r) => data.topProducts.indexOf(r) + 1, className: 'w-8 text-muted' },
                  { key: 'p', header: 'Sản phẩm', render: (r) => <span className="font-medium">{r.productName}</span> },
                  { key: 's', header: 'SKU', render: (r) => <span className="text-muted">{r.sku}</span> },
                  { key: 'q', header: 'Số lượng', render: (r) => formatNumber(r.qty), className: 'text-right tabular-nums', headerClassName: 'text-right' },
                  { key: 'r', header: 'Doanh thu', render: (r) => formatVnd(r.revenue), className: 'text-right tabular-nums font-medium', headerClassName: 'text-right' },
                ]}
              />
            </Card>
            <Card>
              <CardHeader title="Phễu yêu cầu báo giá" description="Theo ngày tạo yêu cầu" />
              <CardBody className="space-y-2.5">
                {Object.values(RfqStatus).map((s) => {
                  const n = data.rfqFunnel[s] ?? 0;
                  return (
                    <div key={s}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span>{RFQ_STATUS_LABEL[s]}</span>
                        <span className="font-medium tabular-nums">{n}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-brand-50">
                        <div className="h-full rounded-full bg-brand-400" style={{ width: `${funnelTotal ? (n / funnelTotal) * 100 : 0}%` }} />
                      </div>
                    </div>
                  );
                })}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
      {can(Permission.ReportExport) && (
        <Card className="mt-5">
          <CardHeader title="Xuất dữ liệu" description="Tệp Excel/CSV, giá nhập chỉ có khi bạn có quyền xem giá vốn" />
          <div className="divide-y divide-line">
            {EXPORTS.map((e) => (
              <ExportRow key={e.kind} kind={e.kind} label={e.label} statuses={e.statuses} range={range} />
            ))}
          </div>
        </Card>
      )}
    </RequirePerm>
  );
}
