'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertTriangle, KeyRound, MonitorPlay, Plus, PenLine } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AD_CAMPAIGN_STATUS_LABEL, AD_OBJECTIVE_LABEL, AdCampaignStatus, Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, DataTable, EmptyState, LinkButton, PageHeader, Pagination, Select, StatusBadge, Tabs } from '@/components/ui';
import { formatCtr, useAdAccounts } from '@/lib/ads';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber, formatVnd } from '@/lib/format';
import type { AdCampaign, Paginated } from '@/lib/types';
import { CreateAdDialog, GenerateAdDialog } from './_ad-dialogs';

export default function AdCampaignsPage() {
  const { can } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [accountId, setAccountId] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<'ai' | 'manual' | null>(null);
  const accounts = useAdAccounts();
  const params = { status: status || undefined, adAccountId: accountId || undefined, page, pageSize: 20 };
  const { data, isLoading } = useQuery({
    queryKey: ['ad-campaigns', params],
    queryFn: () => api<Paginated<AdCampaign>>('/admin/ads/campaigns', { query: params }),
    placeholderData: keepPreviousData,
    enabled: can(Permission.AdsManage),
  });
  const open = (c: AdCampaign) => router.push(`/marketing/quang-cao/${c.id}`);

  return (
    <RequirePerm perm={Permission.AdsManage}>
      <PageHeader
        title="Quảng cáo Meta"
        description="AI/nhân viên tạo đề xuất → gửi duyệt → người có quyền duyệt duyệt và bấm chạy. Không có gì tiêu tiền trước bước “Chạy quảng cáo”."
        actions={
          <>
            <LinkButton href="/marketing/quang-cao/tai-khoan" variant="outline">
              <KeyRound className="h-4 w-4" /> Tài khoản QC
            </LinkButton>
            <Button variant="outline" onClick={() => setDialog('manual')}>
              <Plus className="h-4 w-4" /> Tạo thủ công
            </Button>
            {can(Permission.CatalogRead) && (
              <Button onClick={() => setDialog('ai')}>
                <PenLine className="h-4 w-4" /> Tạo đề xuất bằng AI
              </Button>
            )}
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 pt-3 pb-2">
          <Tabs
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            items={[{ value: '', label: 'Tất cả' }, ...Object.values(AdCampaignStatus).map((s) => ({ value: s, label: AD_CAMPAIGN_STATUS_LABEL[s] }))]}
          />
          <Select
            className="w-56"
            aria-label="Lọc theo tài khoản"
            value={accountId}
            onChange={(e) => {
              setAccountId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả tài khoản</option>
            {accounts.data?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.isActive ? '' : ' (đã tắt)'}
              </option>
            ))}
          </Select>
        </div>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(c) => c.id}
          onRowClick={open}
          empty={<EmptyState icon={<MonitorPlay className="h-5 w-5" />} title="Chưa có chiến dịch" description="Tạo đề xuất bằng AI hoặc tạo thủ công để bắt đầu." />}
          columns={[
            {
              key: 'n',
              header: 'Chiến dịch',
              render: (c) => (
                <div className="flex max-w-sm items-center gap-3">
                  {c.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.name}</p>
                    <p className="truncate text-xs text-muted">
                      {AD_OBJECTIVE_LABEL[c.objective]}
                      {c.product ? ` · ${c.product.name}` : ''}
                    </p>
                  </div>
                </div>
              ),
            },
            { key: 'a', header: 'Tài khoản', render: (c) => <span className="text-xs">{c.adAccount.name}</span> },
            {
              key: 's',
              header: 'Trạng thái',
              render: (c) => (
                <span className="inline-flex items-center gap-1">
                  <StatusBadge kind="ad" status={c.status} />
                  {c.error && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" aria-label={c.error} />}
                </span>
              ),
            },
            { key: 'b', header: 'Ngân sách/ngày', className: 'text-right whitespace-nowrap', headerClassName: 'text-right', render: (c) => formatVnd(c.dailyBudget) },
            {
              key: 'd',
              header: 'Lịch chạy',
              render: (c) => (
                <span className="text-xs whitespace-nowrap">
                  {formatDate(c.startAt)} → {formatDate(c.endAt)}
                </span>
              ),
            },
            { key: 'sp', header: 'Chi tiêu', className: 'text-right whitespace-nowrap', headerClassName: 'text-right', render: (c) => (c.metrics?.spend != null ? formatVnd(c.metrics.spend) : '—') },
            { key: 'cl', header: 'Click', className: 'text-right', headerClassName: 'text-right', render: (c) => formatNumber(c.metrics?.clicks) },
            { key: 'ctr', header: 'CTR', className: 'text-right', headerClassName: 'text-right', render: (c) => formatCtr(c.metrics) },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      {dialog === 'ai' && <GenerateAdDialog onClose={() => setDialog(null)} onDone={open} />}
      {dialog === 'manual' && <CreateAdDialog onClose={() => setDialog(null)} onDone={open} />}
    </RequirePerm>
  );
}
