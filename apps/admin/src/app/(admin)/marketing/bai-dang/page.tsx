'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, List, Megaphone, Plus, PenLine } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Permission, SOCIAL_POST_STATUS_LABEL, SocialPostStatus } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, DataTable, EmptyState, LoadingBlock, PageHeader, Pagination, StatusBadge, Tabs } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn, formatDate } from '@/lib/format';
import { CHANNEL_LABEL } from '@/lib/marketing';
import type { Paginated, SocialPost } from '@/lib/types';
import { GenerateDialog, ManualPostDialog, PostDialog } from './_post-dialogs';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

function Calendar({ status, onOpen }: Readonly<{ status: string; onOpen: (id: string) => void }>) {
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const from = month;
  const to = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59, 999);
  const { data, isLoading } = useQuery({
    queryKey: ['social-posts', 'calendar', month.toISOString(), status],
    queryFn: () => api<Paginated<SocialPost>>('/admin/marketing/posts', { query: { from: from.toISOString(), to: to.toISOString(), status: status || undefined, pageSize: 100 } }),
  });
  const byDay = useMemo(() => {
    const m = new Map<string, SocialPost[]>();
    for (const p of data?.items ?? []) {
      const d = p.publishedAt ?? p.scheduledAt;
      if (!d) continue;
      const k = dayKey(new Date(d));
      m.set(k, [...(m.get(k) ?? []), p]);
    }
    return m;
  }, [data]);
  const offset = (month.getDay() + 6) % 7;
  const days = to.getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
    const n = i - offset + 1;
    const date = n >= 1 && n <= days ? new Date(month.getFullYear(), month.getMonth(), n) : null;
    return { id: date ? dayKey(date) : `blank-${n}`, date };
  });
  const today = dayKey(new Date());

  return (
    <div>
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <Button size="icon" variant="ghost" aria-label="Tháng trước" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <p className="text-sm font-semibold">
          Tháng {month.getMonth() + 1}/{month.getFullYear()}
        </p>
        <Button size="icon" variant="ghost" aria-label="Tháng sau" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      {isLoading ? (
        <LoadingBlock />
      ) : (
        <div className="overflow-x-auto">
          <div className="grid min-w-[720px] grid-cols-7">
            {WEEKDAYS.map((w) => (
              <div key={w} className="border-b border-line bg-surface px-2 py-1.5 text-center text-[11px] font-semibold text-muted">
                {w}
              </div>
            ))}
            {cells.map(({ id, date: d }) => {
              const posts = d ? (byDay.get(dayKey(d)) ?? []) : [];
              return (
                <div key={id} className={cn('min-h-28 border-r border-b border-line p-1.5 [&:nth-child(7n)]:border-r-0', !d && 'bg-surface/50')}>
                  {d && (
                    <>
                      <p className={cn('mb-1 text-right text-[11px]', dayKey(d) === today ? 'font-bold text-brand-600' : 'text-muted')}>{d.getDate()}</p>
                      <div className="space-y-1">
                        {posts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onOpen(p.id)}
                            className="block w-full truncate rounded-md border border-line bg-white px-1.5 py-1 text-left text-[11px] hover:border-brand-300"
                            title={p.caption}
                          >
                            <span className="font-medium">{formatDate(p.publishedAt ?? p.scheduledAt, true).split(' ').pop()}</span> <StatusBadge kind="social" status={p.status} className="ml-0.5 px-1 py-0 text-[9px]" />
                            <span className="block truncate text-muted">{p.product?.name ?? p.caption}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="px-5 py-2 text-xs text-muted">Lịch hiển thị bài có thời gian đăng/đã đăng trong tháng. Bài chưa đặt giờ xem ở chế độ danh sách.</p>
    </div>
  );
}

export default function SocialPostsPage() {
  const { can } = useAuth();
  const [status, setStatus] = useState('');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'ai' | 'manual' | null>(null);
  const params = { status: status || undefined, page, pageSize: 20 };
  const { data, isLoading } = useQuery({
    queryKey: ['social-posts', params],
    queryFn: () => api<Paginated<SocialPost>>('/admin/marketing/posts', { query: params }),
    placeholderData: keepPreviousData,
    enabled: view === 'list',
  });

  return (
    <RequirePerm perm={Permission.MarketingRead}>
      <PageHeader
        title="Bài đăng mạng xã hội"
        description="Quy trình: AI/nhân viên tạo nháp → gửi duyệt → duyệt → lên lịch hoặc đăng ngay"
        actions={
          can(Permission.MarketingWrite) && (
            <>
              <Button variant="outline" onClick={() => setDialog('manual')}>
                <Plus className="h-4 w-4" /> Bài thủ công
              </Button>
              <Button onClick={() => setDialog('ai')}>
                <PenLine className="h-4 w-4" /> Tạo bằng AI
              </Button>
            </>
          )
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
            items={[{ value: '', label: 'Tất cả' }, ...Object.values(SocialPostStatus).map((s) => ({ value: s, label: SOCIAL_POST_STATUS_LABEL[s] }))]}
          />
          <Tabs
            value={view}
            onChange={setView}
            items={[
              { value: 'list', label: <span className="inline-flex items-center gap-1"><List className="h-3.5 w-3.5" /> Danh sách</span> },
              { value: 'calendar', label: <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> Lịch</span> },
            ]}
          />
        </div>
        {view === 'calendar' ? (
          <Calendar status={status} onOpen={setOpen} />
        ) : (
          <>
            <DataTable
              rows={data?.items}
              loading={isLoading}
              rowKey={(p) => p.id}
              onRowClick={(p) => setOpen(p.id)}
              empty={<EmptyState icon={<Megaphone className="h-5 w-5" />} title="Chưa có bài đăng" />}
              columns={[
                {
                  key: 'c',
                  header: 'Nội dung',
                  render: (p) => (
                    <div className="flex max-w-md items-center gap-3">
                      {p.mediaUrls[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.mediaUrls[0]} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate">{p.caption}</p>
                        <p className="truncate text-xs text-muted">{p.product?.name ?? 'Không gắn sản phẩm'}</p>
                      </div>
                    </div>
                  ),
                },
                { key: 'ch', header: 'Kênh', render: (p) => <span className="text-xs">{CHANNEL_LABEL[p.socialAccount.channel]} · {p.socialAccount.name}</span> },
                { key: 'sc', header: 'Lịch / đã đăng', render: (p) => <span className="text-xs">{formatDate(p.publishedAt ?? p.scheduledAt, true)}</span> },
                {
                  key: 's',
                  header: 'Trạng thái',
                  render: (p) => (
                    <span className="inline-flex items-center gap-1">
                      <StatusBadge kind="social" status={p.status} />
                      {p.error && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" aria-label={p.error} />}
                    </span>
                  ),
                },
                { key: 'u', header: 'Người tạo', render: (p) => <span className="text-xs">{p.createdBy?.fullName ?? '—'}</span> },
              ]}
            />
            {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
          </>
        )}
      </Card>
      {open && <PostDialog postId={open} onClose={() => setOpen(null)} />}
      {dialog === 'ai' && (
        <GenerateDialog
          onClose={() => setDialog(null)}
          onDone={(posts) => {
            setDialog(null);
            if (posts[0]) setOpen(posts[0].id);
          }}
        />
      )}
      {dialog === 'manual' && <ManualPostDialog onClose={() => setDialog(null)} />}
    </RequirePerm>
  );
}
