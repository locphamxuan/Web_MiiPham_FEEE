'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ImageField } from '@/components/media-picker';
import { Badge, Button, Card, Checkbox, ConfirmDialog, DataTable, Dialog, EmptyState, Field, Input, PageHeader, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { nullify, useBrands } from '@/lib/catalog';
import { useMut } from '@/lib/hooks';
import type { Brand } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(1, 'Nhập tên thương hiệu').max(120),
  slug: z.string().trim().max(140).regex(/^[a-z0-9-]*$/, 'Chỉ gồm chữ thường không dấu, số, gạch'),
  logoUrl: z.string().nullable(),
  origin: z.string().trim().max(100),
  description: z.string().trim().max(2000),
  isActive: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

function BrandDialog({ editing, onClose }: Readonly<{ editing?: Brand; onClose: () => void }>) {
  const { register, handleSubmit, control, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: editing?.name ?? '',
      slug: editing?.slug ?? '',
      logoUrl: editing?.logoUrl ?? null,
      origin: editing?.origin ?? '',
      description: editing?.description ?? '',
      isActive: editing?.isActive ?? true,
    },
  });
  const save = useMut(
    (v: FormValues) => {
      const body = { ...v, slug: v.slug || undefined, origin: nullify(v.origin), description: nullify(v.description) };
      return editing ? api(`/admin/brands/${editing.id}`, { method: 'PATCH', body }) : api('/admin/brands', { method: 'POST', body });
    },
    { success: 'Đã lưu thương hiệu', invalidate: [['brands']], onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      title={editing ? `Sửa thương hiệu "${editing.name}"` : 'Thêm thương hiệu'}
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
        <Field label="Tên thương hiệu" required error={e.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Slug" error={e.slug?.message} hint="Để trống để tạo tự động">
          <Input {...register('slug')} />
        </Field>
        <Field label="Xuất xứ" error={e.origin?.message}>
          <Input {...register('origin')} placeholder="VD: Hàn Quốc" />
        </Field>
        <div className="flex items-end">
          <Checkbox label="Đang hoạt động" {...register('isActive')} />
        </div>
        <Field label="Logo" className="sm:col-span-2">
          <Controller control={control} name="logoUrl" render={({ field }) => <ImageField value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Giới thiệu" className="sm:col-span-2" error={e.description?.message}>
          <Textarea rows={4} {...register('description')} />
        </Field>
      </form>
    </Dialog>
  );
}

export default function BrandsPage() {
  const { can } = useAuth();
  const { data, isLoading } = useBrands();
  const [dialog, setDialog] = useState<{ editing?: Brand } | null>(null);
  const [del, setDel] = useState<Brand | null>(null);
  const remove = useMut((id: string) => api(`/admin/brands/${id}`, { method: 'DELETE' }), { success: 'Đã xoá thương hiệu', invalidate: [['brands']], onSuccess: () => setDel(null) });
  const canWrite = can(Permission.CatalogWrite);

  return (
    <RequirePerm perm={Permission.CatalogRead}>
      <PageHeader
        title="Thương hiệu"
        actions={
          canWrite && (
            <Button onClick={() => setDialog({})}>
              <Plus className="h-4 w-4" /> Thêm thương hiệu
            </Button>
          )
        }
      />
      <Card>
        <DataTable
          rows={data}
          loading={isLoading}
          rowKey={(b) => b.id}
          empty={<EmptyState icon={<Tags className="h-5 w-5" />} title="Chưa có thương hiệu" />}
          columns={[
            {
              key: 'name',
              header: 'Thương hiệu',
              render: (b) => (
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-lg border border-line bg-surface text-xs font-semibold text-brand-600">
                    {b.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.logoUrl} alt="" className="h-full w-full object-contain" />
                    ) : (
                      b.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-muted">/{b.slug}</p>
                  </div>
                </div>
              ),
            },
            { key: 'origin', header: 'Xuất xứ', render: (b) => b.origin ?? '—' },
            { key: 'count', header: 'Sản phẩm', render: (b) => b._count?.products ?? 0, className: 'tabular-nums' },
            { key: 'active', header: 'Trạng thái', render: (b) => (b.isActive ? <Badge tone="green">Hoạt động</Badge> : <Badge>Ẩn</Badge>) },
            {
              key: 'a',
              header: '',
              className: 'text-right',
              render: (b) =>
                canWrite && (
                  <div className="flex justify-end">
                    <Button size="icon" variant="ghost" aria-label={`Sửa ${b.name}`} onClick={() => setDialog({ editing: b })}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={`Xoá ${b.name}`} onClick={() => setDel(b)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                ),
            },
          ]}
        />
      </Card>
      {dialog && <BrandDialog editing={dialog.editing} onClose={() => setDialog(null)} />}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title={`Xoá thương hiệu "${del?.name ?? ''}"?`}
        message="Chỉ xoá được khi thương hiệu không còn sản phẩm."
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
