'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Badge, Card, DataTable, Dialog, EmptyState, PageHeader, Pagination } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, formatNumber } from '@/lib/format';
import type { AiGeneration, Paginated } from '@/lib/types';

const KIND = { PRODUCT_DESCRIPTION: { label: 'Mô tả sản phẩm', tone: 'blue' }, SOCIAL_CAPTION: { label: 'Bài đăng MXH', tone: 'purple' } } as const;

function pretty(output: string) {
  try {
    return JSON.stringify(JSON.parse(output), null, 2);
  } catch {
    return output;
  }
}

export default function AiGenerationsPage() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AiGeneration | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['ai-generations', page],
    queryFn: () => api<Paginated<AiGeneration>>('/admin/marketing/ai/generations', { query: { page } }),
    placeholderData: keepPreviousData,
  });

  return (
    <RequirePerm perm={Permission.MarketingRead}>
      <PageHeader title="Nội dung AI" description="Nhật ký mọi lần gọi AI – nội dung chỉ là bản nháp cho đến khi được người duyệt áp dụng" />
      <Card>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(g) => g.id}
          onRowClick={setOpen}
          empty={<EmptyState icon={<ScrollText className="h-5 w-5" />} title="Chưa có nội dung AI nào" />}
          columns={[
            { key: 't', header: 'Thời gian', cell: (g) => <span className="text-xs">{formatDate(g.createdAt, true)}</span> },
            { key: 'k', header: 'Loại', cell: (g) => <Badge tone={KIND[g.kind].tone}>{KIND[g.kind].label}</Badge> },
            {
              key: 'p',
              header: 'Sản phẩm',
              cell: (g) =>
                g.productId ? (
                  <Link href={`/san-pham/${g.productId}`} onClick={(e) => e.stopPropagation()} className="hover:text-brand-700">
                    {g.product?.name ?? '—'}
                  </Link>
                ) : (
                  '—'
                ),
            },
            { key: 'm', header: 'Mô hình', cell: (g) => <span className="text-xs text-muted">{g.provider} / {g.model}</span> },
            { key: 'tk', header: 'Token (vào/ra)', cell: (g) => <span className="text-xs tabular-nums">{formatNumber(g.tokensIn)} / {formatNumber(g.tokensOut)}</span> },
            { key: 'u', header: 'Người tạo', cell: (g) => g.createdBy?.fullName ?? '—' },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      <Dialog open={!!open} onClose={() => setOpen(null)} size="lg" title="Chi tiết lần tạo nội dung" description={open ? `${KIND[open.kind].label} · ${formatDate(open.createdAt, true)} · ${open.model}` : undefined}>
        {open && (
          <div className="space-y-4">
            <div>
              <p className="mb-1 text-xs font-medium text-muted">Kết quả</p>
              <pre className="max-h-80 overflow-auto rounded-lg bg-surface p-3 text-xs whitespace-pre-wrap">{pretty(open.output)}</pre>
            </div>
            <details>
              <summary className="cursor-pointer text-xs font-medium text-muted">Prompt gửi AI</summary>
              <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-surface p-3 text-xs whitespace-pre-wrap">{open.prompt}</pre>
            </details>
          </div>
        )}
      </Dialog>
    </RequirePerm>
  );
}
