'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission, POST_TOPIC_LABEL, PostTopic } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ImageField } from '@/components/media-picker';
import { RichTextEditor } from '@/components/rich-text-editor';
import { Alert, Button, Card, CardBody, CardHeader, Dialog, Field, Input, LoadingBlock, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { nullify } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { safeHtml } from '@/lib/html';
import type { CmsPost } from '@/lib/types';

const schema = z.object({
  title: z.string().trim().min(1, 'Nhập tiêu đề').max(200),
  slug: z.string().trim().max(160).regex(/^[a-z0-9-]*$/, 'Chỉ gồm chữ thường không dấu, số, gạch'),
  excerpt: z.string().trim().max(500),
  content: z.string().max(200_000),
  coverUrl: z.string().nullable(),
  topic: z.enum(PostTopic).or(z.literal('')),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
});
type FormValues = z.infer<typeof schema>;

const toForm = (p?: CmsPost): FormValues => ({
  title: p?.title ?? '',
  slug: p?.slug ?? '',
  excerpt: p?.excerpt ?? '',
  content: p?.content ?? '',
  coverUrl: p?.coverUrl ?? null,
  topic: p?.topic ?? '',
  status: p?.status ?? 'DRAFT',
});

function Editor({ post }: Readonly<{ post?: CmsPost }>) {
  const router = useRouter();
  const qc = useQueryClient();
  const [preview, setPreview] = useState(false);
  const { register, handleSubmit, control, formState, watch, reset } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(post) });
  const save = useMut(
    (v: FormValues) => {
      const body = { ...v, slug: v.slug || undefined, excerpt: nullify(v.excerpt), coverUrl: v.coverUrl || null, topic: v.topic || null };
      return post ? api<CmsPost>(`/admin/cms/posts/${post.id}`, { method: 'PATCH', body }) : api<CmsPost>('/admin/cms/posts', { method: 'POST', body });
    },
    {
      success: 'Đã lưu bài viết',
      invalidate: [['cms-posts']],
      onSuccess: (p) => {
        if (!post) return router.replace(`/noi-dung/bai-viet/${p.id}`);
        reset(toForm(p));
        qc.setQueryData(['cms-post', p.id], p);
      },
    },
  );
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
      <PageHeader
        back="/noi-dung/bai-viet"
        title={post ? post.title : 'Viết bài mới'}
        badge={post && <StatusBadge kind="content" status={post.status} />}
        description={post?.publishedAt ? `Xuất bản ${formatDate(post.publishedAt, true)}` : undefined}
        actions={
          <>
            <Button variant="outline" onClick={() => setPreview(true)}>
              <Eye className="h-4 w-4" /> Xem trước
            </Button>
            <Button type="submit" loading={save.isPending} disabled={!!post && !formState.isDirty}>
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
            <Field label="Tóm tắt" hint={`${watch('excerpt').length}/500 – hiển thị ở danh sách bài viết`} error={e.excerpt?.message}>
              <Textarea rows={2} {...register('excerpt')} />
            </Field>
            <Field label="Nội dung" error={e.content?.message}>
              <Controller control={control} name="content" render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} minHeight={420} />} />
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
              <Field label="Chủ đề" hint="Dùng để lọc bài ở trang Tin tức">
                <Select {...register('topic')}>
                  <option value="">Không chọn</option>
                  {Object.entries(POST_TOPIC_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Đường dẫn" error={e.slug?.message} hint="Để trống để tạo tự động từ tiêu đề">
                <Input {...register('slug')} />
              </Field>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Ảnh bìa" />
            <CardBody>
              <Controller control={control} name="coverUrl" render={({ field }) => <ImageField value={field.value} onChange={field.onChange} />} />
            </CardBody>
          </Card>
        </div>
      </div>
      <Dialog open={preview} onClose={() => setPreview(false)} size="lg" title={watch('title') || 'Xem trước'}>
        {watch('coverUrl') && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={watch('coverUrl') ?? ''} alt="" className="mb-4 w-full rounded-lg object-cover" />
        )}
        <div className="prose-admin text-sm" dangerouslySetInnerHTML={{ __html: safeHtml(watch('content')) }} />
      </Dialog>
    </form>
  );
}

function ExistingEditor({ data, isLoading, error }: Readonly<{ data: CmsPost | undefined; isLoading: boolean; error: unknown }>) {
  if (isLoading) return <LoadingBlock />;
  if (error || !data) return <Alert tone="error">{errorMessage(error)}</Alert>;
  return <Editor key={data.id} post={data} />;
}

export default function PostEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'moi';
  const { data, isLoading, error } = useQuery({ queryKey: ['cms-post', id], queryFn: () => api<CmsPost>(`/admin/cms/posts/${id}`), enabled: !isNew });
  return (
    <RequirePerm perm={Permission.CmsWrite}>
      {isNew ? <Editor /> : <ExistingEditor data={data} isLoading={isLoading} error={error} />}
    </RequirePerm>
  );
}
