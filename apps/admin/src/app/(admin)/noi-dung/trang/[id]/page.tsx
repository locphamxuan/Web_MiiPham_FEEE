'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { RichTextEditor } from '@/components/rich-text-editor';
import { Alert, Button, Card, CardBody, CardHeader, Dialog, Field, Input, LoadingBlock, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { nullify } from '@/lib/catalog';
import { useMut } from '@/lib/hooks';
import { safeHtml } from '@/lib/html';
import type { CmsPage, ContentStatus } from '@/lib/types';

const schema = z.object({
  title: z.string().trim().min(1, 'Nhập tiêu đề').max(200),
  slug: z.string().trim().max(160).regex(/^[a-z0-9-]*$/, 'Chỉ gồm chữ thường không dấu, số, gạch'),
  content: z.string().max(200_000),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
  seoTitle: z.string().trim().max(200),
  seoDescription: z.string().trim().max(400),
});
type FormValues = z.infer<typeof schema>;

function Editor({ page }: Readonly<{ page?: CmsPage }>) {
  const router = useRouter();
  const qc = useQueryClient();
  const [preview, setPreview] = useState(false);
  const { register, handleSubmit, control, formState, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: page?.title ?? '',
      slug: page?.slug ?? '',
      content: page?.content ?? '',
      status: (page?.status ?? 'DRAFT') as ContentStatus,
      seoTitle: page?.seoTitle ?? '',
      seoDescription: page?.seoDescription ?? '',
    },
  });
  const save = useMut(
    (v: FormValues) => {
      const body = { ...v, slug: v.slug || undefined, seoTitle: nullify(v.seoTitle), seoDescription: nullify(v.seoDescription) };
      return page ? api<CmsPage>(`/admin/cms/pages/${page.id}`, { method: 'PATCH', body }) : api<CmsPage>('/admin/cms/pages', { method: 'POST', body });
    },
    {
      success: 'Đã lưu trang',
      invalidate: [['cms-pages']],
      onSuccess: (p) => {
        if (!page) return router.replace(`/noi-dung/trang/${p.id}`);
        reset({ title: p.title, slug: p.slug, content: p.content, status: p.status, seoTitle: p.seoTitle ?? '', seoDescription: p.seoDescription ?? '' });
        qc.setQueryData(['cms-page', p.id], p);
      },
    },
  );
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
      <PageHeader
        back="/noi-dung/trang"
        title={page ? page.title : 'Thêm trang'}
        badge={page && <StatusBadge kind="content" status={page.status} />}
        actions={
          <>
            <Button variant="outline" onClick={() => setPreview(true)}>
              <Eye className="h-4 w-4" /> Xem trước
            </Button>
            <Button type="submit" loading={save.isPending} disabled={!!page && !formState.isDirty}>
              Lưu
            </Button>
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardBody className="space-y-4">
            <Field label="Tiêu đề" required error={e.title?.message}>
              <Input {...register('title')} />
            </Field>
            <Field label="Nội dung" error={e.content?.message}>
              <Controller control={control} name="content" render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} minHeight={380} />} />
            </Field>
          </CardBody>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Xuất bản" />
            <CardBody className="space-y-4">
              <Field label="Trạng thái">
                <Select {...register('status')}>
                  <option value="DRAFT">Nháp</option>
                  <option value="PUBLISHED">Đã xuất bản</option>
                  <option value="ARCHIVED">Lưu trữ</option>
                </Select>
              </Field>
              <Field label="Đường dẫn" error={e.slug?.message} hint="Để trống để tạo tự động từ tiêu đề">
                <Input {...register('slug')} />
              </Field>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="SEO" />
            <CardBody className="space-y-4">
              <Field label="Tiêu đề SEO" hint={`${watch('seoTitle').length}/65`}>
                <Input {...register('seoTitle')} />
              </Field>
              <Field label="Mô tả SEO" hint={`${watch('seoDescription').length}/160`}>
                <Textarea rows={3} {...register('seoDescription')} />
              </Field>
            </CardBody>
          </Card>
        </div>
      </div>
      <Dialog open={preview} onClose={() => setPreview(false)} size="lg" title={watch('title') || 'Xem trước'}>
        <div className="prose-admin text-sm" dangerouslySetInnerHTML={{ __html: safeHtml(watch('content')) }} />
      </Dialog>
    </form>
  );
}

function ExistingEditor({ data, isLoading, error }: Readonly<{ data: CmsPage | undefined; isLoading: boolean; error: unknown }>) {
  if (isLoading) return <LoadingBlock />;
  if (error || !data) return <Alert tone="error">{errorMessage(error)}</Alert>;
  return <Editor key={data.id} page={data} />;
}

export default function PageEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'moi';
  const { data, isLoading, error } = useQuery({ queryKey: ['cms-page', id], queryFn: () => api<CmsPage>(`/admin/cms/pages/${id}`), enabled: !isNew });
  return (
    <RequirePerm perm={Permission.CmsWrite}>
      {isNew ? <Editor /> : <ExistingEditor data={data} isLoading={isLoading} error={error} />}
    </RequirePerm>
  );
}
