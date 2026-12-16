'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Newspaper, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, LinkButton, PageHeader, Pagination, StatusBadge, Switch } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { CmsPost, Paginated } from '@/lib/types';

export default function PostsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [del, setDel] = useState<CmsPost | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['cms-posts', page], queryFn: () => api<Paginated<CmsPost>>('/admin/cms/posts', { query: { page } }), placeholderData: keepPreviousData });
  const publish = useMut((p: CmsPost) => api(`/admin/cms/posts/${p.id}`, { method: 'PATCH', body: { status: p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' } }), {
    success: (_, p) => (p.status === 'PUBLISHED' ? 'Đã chuyển về nháp' : 'Đã xuất bản'),
    invalidate: [['cms-posts']],
  });
  const remove = useMut((id: string) => api(`/admin/cms/posts/${id}`, { method: 'DELETE' }), { success: 'Đã xoá bài viết', invalidate: [['cms-posts']], onSuccess: () => setDel(null) });

  return (
    <RequirePerm perm={Permission.CmsWrite}>
      <PageHeader
        title="Bài viết"
        description="Tin tức, kiến thức sản phẩm, hướng dẫn kinh doanh mỹ phẩm"
        actions={
          <LinkButton href="/noi-dung/bai-viet/moi">
            <Plus className="h-4 w-4" /> Viết bài
          </LinkButton>
        }
      />
      <Card>
        <DataTable
          rows={data?.items}
          loading={isLoading}
          rowKey={(p) => p.id}
          onRowClick={(p) => router.push(`/noi-dung/bai-viet/${p.id}`)}
          empty={<EmptyState icon={<Newspaper className="h-5 w-5" />} title="Chưa có bài viết" />}
          columns={[
            {
              key: 't',
              header: 'Bài viết',
              cell: (p) => (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-16 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
                    {p.coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.coverUrl} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="max-w-96 truncate font-medium">{p.title}</p>
                    <p className="max-w-96 truncate text-xs text-muted">{p.excerpt ?? `/${p.slug}`}</p>
                  </div>
                </div>
              ),
            },
            { key: 's', header: 'Trạng thái', cell: (p) => <StatusBadge kind="content" status={p.status} /> },
            { key: 'pub', header: 'Xuất bản lúc', cell: (p) => <span className="text-xs text-muted">{formatDate(p.publishedAt, true)}</span> },
            { key: 'u', header: 'Cập nhật', cell: (p) => <span className="text-xs text-muted">{formatDate(p.updatedAt, true)}</span> },
            {
              key: 'a',
              header: 'Hiển thị',
              cell: (p) => (
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <Switch checked={p.status === 'PUBLISHED'} onChange={() => publish.mutate(p)} label="Xuất bản" />
                  <Button size="icon" variant="ghost" aria-label={`Xoá ${p.title}`} onClick={() => setDel(p)}>
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              ),
            },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title={`Xoá bài viết "${del?.title ?? ''}"?`}
        message="Bài viết sẽ bị gỡ khỏi website (xoá mềm)."
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
