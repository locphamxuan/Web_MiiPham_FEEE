'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ImageField } from '@/components/media-picker';
import { Badge, Button, Card, Checkbox, ConfirmDialog, Dialog, EmptyState, Field, Input, LoadingBlock, PageHeader, Select, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { buildTree, flattenTree, indentLabel, nullify, type TreeNode, useCategories } from '@/lib/catalog';
import { cn } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { Category } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(2, 'Tên tối thiểu 2 ký tự').max(120),
  slug: z.string().trim().max(140).regex(/^[a-z0-9-]*$/, 'Chỉ gồm chữ thường không dấu, số, gạch'),
  description: z.string().trim().max(2000),
  imageUrl: z.string().nullable(),
  parentId: z.string(),
  sortOrder: z.number({ error: 'Nhập số' }).int(),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

function descendants(list: Category[], id: string): Set<string> {
  const out = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of list) {
      if (c.parentId && out.has(c.parentId) && !out.has(c.id)) {
        out.add(c.id);
        grew = true;
      }
    }
  }
  return out;
}

function CategoryDialog({ open, onClose, editing, parentId, all }: Readonly<{ open: boolean; onClose: () => void; editing?: Category; parentId?: string; all: Category[] }>) {
  const { register, handleSubmit, control, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: editing?.name ?? '',
      slug: editing?.slug ?? '',
      description: editing?.description ?? '',
      imageUrl: editing?.imageUrl ?? null,
      parentId: editing?.parentId ?? parentId ?? '',
      sortOrder: editing?.sortOrder ?? 0,
      isActive: editing?.isActive ?? true,
      isFeatured: editing?.isFeatured ?? false,
    },
  });
  const blocked = useMemo(() => (editing ? descendants(all, editing.id) : new Set<string>()), [all, editing]);
  const options = flattenTree(all).filter((c) => !blocked.has(c.id));
  const save = useMut(
    (v: FormValues) => {
      const body = { ...v, slug: v.slug || undefined, description: nullify(v.description), parentId: v.parentId || null };
      return editing ? api(`/admin/categories/${editing.id}`, { method: 'PATCH', body }) : api('/admin/categories', { method: 'POST', body });
    },
    { success: 'Đã lưu danh mục', invalidate: [['categories']], onSuccess: onClose },
  );
  const e = formState.errors;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? `Sửa danh mục "${editing.name}"` : 'Thêm danh mục'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={save.isPending} onClick={handleSubmit((v) => save.mutate(v))}>
            Lưu
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
        <Field label="Tên danh mục" required error={e.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Slug" error={e.slug?.message} hint="Để trống để tạo tự động">
          <Input {...register('slug')} />
        </Field>
        <Field label="Danh mục cha" className="sm:col-span-2">
          <Select {...register('parentId')}>
            <option value="">— Danh mục gốc —</option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {indentLabel(c)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mô tả" className="sm:col-span-2" error={e.description?.message}>
          <Textarea {...register('description')} />
        </Field>
        <Field label="Ảnh đại diện" className="sm:col-span-2">
          <Controller control={control} name="imageUrl" render={({ field }) => <ImageField value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Thứ tự hiển thị" error={e.sortOrder?.message}>
          <Input type="number" {...register('sortOrder', { valueAsNumber: true })} />
        </Field>
        <div className="flex flex-col justify-end gap-2">
          <Checkbox label="Đang hiển thị" {...register('isActive')} />
          <Checkbox label="Nổi bật trên trang chủ" {...register('isFeatured')} />
        </div>
      </form>
    </Dialog>
  );
}

function Row({ node, canWrite, onEdit, onAdd, onDelete, collapsed, toggle }: Readonly<{ node: TreeNode; canWrite: boolean; onEdit: (c: Category) => void; onAdd: (parentId: string) => void; onDelete: (c: Category) => void; collapsed: Set<string>; toggle: (id: string) => void }>) {
  const open = !collapsed.has(node.id);
  return (
    <>
      <li className="flex items-center gap-2 border-b border-line/70 py-2 pr-5 hover:bg-brand-50/40" style={{ paddingLeft: `${1.25 + node.depth * 1.5}rem` }}>
        <button
          type="button"
          aria-label={open ? 'Thu gọn' : 'Mở rộng'}
          aria-expanded={open}
          onClick={() => toggle(node.id)}
          className={cn('rounded p-0.5 text-muted hover:bg-brand-100', !node.children.length && 'invisible')}
        >
          <ChevronRight className={cn('h-4 w-4 transition-transform', open && 'rotate-90')} />
        </button>
        {node.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={node.imageUrl} alt="" className="h-7 w-7 rounded-md object-cover" />
        ) : (
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand-50 text-brand-400">
            <FolderTree className="h-3.5 w-3.5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{node.name}</p>
          <p className="truncate text-xs text-muted">/{node.slug}</p>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          {node.isFeatured && <Badge tone="pink">Nổi bật</Badge>}
          {!node.isActive && <Badge>Ẩn</Badge>}
          <Badge tone="blue">{node._count?.products ?? 0} SP</Badge>
          <span className="w-10 text-right text-xs text-muted">#{node.sortOrder}</span>
        </div>
        {canWrite && (
          <div className="flex">
            <Button size="icon" variant="ghost" aria-label="Thêm danh mục con" title="Thêm danh mục con" onClick={() => onAdd(node.id)}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Sửa" onClick={() => onEdit(node)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Xoá" onClick={() => onDelete(node)}>
              <Trash2 className="h-3.5 w-3.5 text-red-500" />
            </Button>
          </div>
        )}
      </li>
      {open && node.children.map((c) => <Row key={c.id} node={c} canWrite={canWrite} onEdit={onEdit} onAdd={onAdd} onDelete={onDelete} collapsed={collapsed} toggle={toggle} />)}
    </>
  );
}

export default function CategoriesPage() {
  const { can } = useAuth();
  const { data, isLoading } = useCategories();
  const [dialog, setDialog] = useState<{ editing?: Category; parentId?: string } | null>(null);
  const [del, setDel] = useState<Category | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const tree = useMemo(() => buildTree(data ?? []), [data]);
  const remove = useMut((id: string) => api(`/admin/categories/${id}`, { method: 'DELETE' }), { success: 'Đã xoá danh mục', invalidate: [['categories']], onSuccess: () => setDel(null) });
  const canWrite = can(Permission.CatalogWrite);
  const toggleCollapsed = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  let body: ReactNode;
  if (isLoading) body = <LoadingBlock />;
  else if (tree.length) {
    body = (
      <ul>
        {tree.map((n) => (
          <Row
            key={n.id}
            node={n}
            canWrite={canWrite}
            onEdit={(c) => setDialog({ editing: c })}
            onAdd={(parentId) => setDialog({ parentId })}
            onDelete={setDel}
            collapsed={collapsed}
            toggle={toggleCollapsed}
          />
        ))}
      </ul>
    );
  } else body = <EmptyState icon={<FolderTree className="h-5 w-5" />} title="Chưa có danh mục" />;

  return (
    <RequirePerm perm={Permission.CatalogRead}>
      <PageHeader
        title="Danh mục"
        description="Cây danh mục sản phẩm (cha – con)"
        actions={
          canWrite && (
            <Button onClick={() => setDialog({})}>
              <Plus className="h-4 w-4" /> Thêm danh mục
            </Button>
          )
        }
      />
      <Card>{body}</Card>
      {dialog && <CategoryDialog open onClose={() => setDialog(null)} editing={dialog.editing} parentId={dialog.parentId} all={data ?? []} />}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && remove.mutate(del.id)}
        loading={remove.isPending}
        danger
        title={`Xoá danh mục "${del?.name ?? ''}"?`}
        message="Chỉ xoá được khi danh mục không còn danh mục con và sản phẩm."
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
