'use client';
import { useQuery } from '@tanstack/react-query';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, LinkButton, PageHeader, StatusBadge, Switch } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { CmsPage } from '@/lib/types';

export default function PagesPage() {
  const router = useRouter();
  const { data, isLoading } = useQuery({ queryKey: ['cms-pages'], queryFn: () => api<CmsPage[]>('/admin/cms/pages') });
  const [del, setDel] = useState<CmsPage | null>(null);
  const publish = useMut((p: CmsPage) => api(`/admin/cms/pages/${p.id}`, { method: 'PATCH', body: { status: p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' } }), {
    success: (_, p) => (p.status === 'PUBLISHED' ? 'Đã chuyển về nháp' : 'Đã xuất bản'),
    invalidate: [['cms-pages']],
  });
  const remove = useMut((id: string) => api(`/admin/cms/pages/${id}`, { method: 'DELETE' }), { success: 'Đã xoá trang', invalidate: [['cms-pages']], onSuccess: () => setDel(null) });

  return (
    <RequirePerm perm={Permission.CmsWrite}>
      <PageHeader
        title="Trang tĩnh"
        description="Giới thiệu, chính sách giao hàng, đổi trả, điều khoản..."
        actions={
          <LinkButton href="/noi-dung/trang/moi">
            <Plus className="h-4 w-4" /> Thêm trang
          </LinkButton>
        }
      />
      <Card>
        <DataTable
          rows={data}
          loading={isLoading}
          rowKey={(p) => p.id}
          onRowClick={(p) => router.push(`/noi-dung/trang/${p.id}`)}
          empty={<EmptyState icon={<FileText className="h-5 w-5" />} title="Chưa có trang nào" />}
          columns={[
            { key: 't', header: 'Tiêu đề', cell: (p) => <span className="font-medium">{p.title}</span> },
            { key: 's', header: 'Đường dẫn', cell: (p) => <span className="text-xs text-muted">/trang/{p.slug}</span> },
            { key: 'st', header: 'Trạng thái', cell: (p) => <StatusBadge kind="content" status={p.status} /> },
            { key: 'u', header: 'Cập nhật', cell: (p) => <span className="text-xs text-muted">{formatDate(p.updatedAt, true)}</span> },
            {
              key: 'a',
              header: 'Xuất bản',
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
      </Card>
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title={`Xoá trang "${del?.title ?? ''}"?`}
        message="Trang sẽ bị xoá vĩnh viễn và không thể khôi phục."
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
