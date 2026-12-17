'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Image as ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ImageField } from '@/components/media-picker';
import { Badge, Button, Card, Checkbox, ConfirmDialog, Dialog, EmptyState, Field, Input, LoadingBlock, PageHeader, Switch } from '@/components/ui';
import { api } from '@/lib/api';
import { nullify } from '@/lib/catalog';
import { formatDate, toDateTimeInput } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { Banner } from '@/lib/types';

const schema = z
  .object({
    title: z.string().trim().min(1, 'Nhập tiêu đề').max(200),
    subtitle: z.string().trim().max(300),
    imageUrl: z.string({ error: 'Chọn ảnh banner' }).url('Chọn ảnh banner'),
    linkUrl: z.string().trim().max(1000),
    sortOrder: z.number({ error: 'Nhập số' }).int(),
    isActive: z.boolean(),
    startsAt: z.string(),
    endsAt: z.string(),
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.startsAt < v.endsAt, { path: ['endsAt'], message: 'Kết thúc phải sau bắt đầu' });
type FormValues = z.infer<typeof schema>;

function BannerDialog({ editing, nextOrder, onClose }: Readonly<{ editing?: Banner; nextOrder: number; onClose: () => void }>) {
  const { register, handleSubmit, control, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: editing?.title ?? '',
      subtitle: editing?.subtitle ?? '',
      imageUrl: editing?.imageUrl ?? '',
      linkUrl: editing?.linkUrl ?? '',
      sortOrder: editing?.sortOrder ?? nextOrder,
      isActive: editing?.isActive ?? true,
      startsAt: toDateTimeInput(editing?.startsAt),
      endsAt: toDateTimeInput(editing?.endsAt),
    },
  });
  const save = useMut(
    (v: FormValues) => {
      const body = {
        ...v,
        subtitle: nullify(v.subtitle),
        linkUrl: nullify(v.linkUrl),
        startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : null,
        endsAt: v.endsAt ? new Date(v.endsAt).toISOString() : null,
      };
      return editing ? api(`/admin/cms/banners/${editing.id}`, { method: 'PATCH', body }) : api('/admin/cms/banners', { method: 'POST', body });
    },
    { success: 'Đã lưu banner', invalidate: [['banners']], onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={editing ? 'Sửa banner' : 'Thêm banner'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Lưu
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Ảnh banner" required className="sm:col-span-2" error={e.imageUrl?.message} hint="Khuyến nghị tỉ lệ 16:6, tối thiểu 1600px chiều ngang">
          <Controller control={control} name="imageUrl" render={({ field }) => <ImageField value={field.value || null} onChange={(u) => field.onChange(u ?? '')} />} />
        </Field>
        <Field label="Tiêu đề" required error={e.title?.message}>
          <Input {...register('title')} />
        </Field>
        <Field label="Phụ đề" error={e.subtitle?.message}>
          <Input {...register('subtitle')} />
        </Field>
        <Field label="Liên kết khi bấm" className="sm:col-span-2" hint="VD: /danh-muc/cham-soc-toc hoặc https://...">
          <Input {...register('linkUrl')} />
        </Field>
        <Field label="Bắt đầu hiển thị" hint="Để trống = ngay lập tức">
          <Input type="datetime-local" {...register('startsAt')} />
        </Field>
        <Field label="Kết thúc" error={e.endsAt?.message} hint="Để trống = không giới hạn">
          <Input type="datetime-local" {...register('endsAt')} />
        </Field>
        <Field label="Thứ tự" error={e.sortOrder?.message}>
          <Input type="number" {...register('sortOrder', { valueAsNumber: true })} />
        </Field>
        <div className="flex items-end">
          <Checkbox label="Đang bật" {...register('isActive')} />
        </div>
      </form>
    </Dialog>
  );
}

function BannerStatus({ banner, now }: Readonly<{ banner: Banner; now: Date }>) {
  if (banner.endsAt && new Date(banner.endsAt) < now) return <Badge tone="gray">Đã hết hạn</Badge>;
  if (banner.startsAt && new Date(banner.startsAt) > now) return <Badge tone="orange">Hẹn giờ</Badge>;
  if (banner.isActive) return <Badge tone="green">Đang hiển thị</Badge>;
  return <Badge>Tắt</Badge>;
}

export default function BannersPage() {
  const { data, isLoading } = useQuery({ queryKey: ['banners'], queryFn: () => api<Banner[]>('/admin/cms/banners') });
  const [dialog, setDialog] = useState<{ editing?: Banner } | null>(null);
  const [del, setDel] = useState<Banner | null>(null);
  const toggle = useMut((b: Banner) => api(`/admin/cms/banners/${b.id}`, { method: 'PATCH', body: { isActive: !b.isActive } }), { invalidate: [['banners']], success: (_, b) => (b.isActive ? 'Đã tắt banner' : 'Đã bật banner') });
  const remove = useMut((id: string) => api(`/admin/cms/banners/${id}`, { method: 'DELETE' }), { success: 'Đã xoá banner', invalidate: [['banners']], onSuccess: () => setDel(null) });
  const now = new Date();


  let content: ReactNode;
  if (isLoading) content = <LoadingBlock />;
  else if (data?.length) {
    content = (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((b) => (
          <Card key={b.id} className="overflow-hidden">
            <div className="relative aspect-[16/6] bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.imageUrl} alt={b.title} className="h-full w-full object-cover" />
              <span className="absolute top-2 left-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold">#{b.sortOrder}</span>
            </div>
            <div className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.title}</p>
                  {b.subtitle && <p className="truncate text-xs text-muted">{b.subtitle}</p>}
                </div>
                <Switch checked={b.isActive} onChange={() => toggle.mutate(b)} label={b.isActive ? 'Tắt banner' : 'Bật banner'} />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <BannerStatus banner={b} now={now} />
                {(b.startsAt || b.endsAt) && (
                  <span>
                    {formatDate(b.startsAt, true)} → {formatDate(b.endsAt, true)}
                  </span>
                )}
              </div>
              {b.linkUrl && (
                <p className="flex items-center gap-1 truncate text-xs text-brand-700">
                  <ExternalLink className="h-3 w-3 shrink-0" /> {b.linkUrl}
                </p>
              )}
              <div className="flex justify-end gap-1 pt-1">
                <Button size="sm" variant="ghost" onClick={() => setDialog({ editing: b })}>
                  <Pencil className="h-3.5 w-3.5" /> Sửa
                </Button>
                <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDel(b)}>
                  <Trash2 className="h-3.5 w-3.5" /> Xoá
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  } else {
    content = (
      <Card>
        <EmptyState icon={<ImageIcon className="h-5 w-5" />} title="Chưa có banner" />
      </Card>
    );
  }

  return (
    <RequirePerm perm={Permission.CmsWrite}>
      <PageHeader
        title="Banner trang chủ"
        description="Sắp xếp theo thứ tự tăng dần. Banner chỉ hiển thị khi đang bật và trong thời gian hiệu lực."
        actions={
          <Button onClick={() => setDialog({})}>
            <Plus className="h-4 w-4" /> Thêm banner
          </Button>
        }
      />
      {content}
      {dialog && <BannerDialog editing={dialog.editing} nextOrder={(data?.at(-1)?.sortOrder ?? 0) + 1} onClose={() => setDialog(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} loading={remove.isPending} danger title="Xoá banner?" confirmText="Xoá" />
    </RequirePerm>
  );
}
