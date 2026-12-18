'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, ExternalLink, ImagePlus, Pencil, Plus, PenLine, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Permission, PRODUCT_TRANSITIONS, type ProductStatus } from '@b2b/shared';
import { MediaPicker } from '@/components/media-picker';
import { RichTextEditor } from '@/components/rich-text-editor';
import {
  Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, ConfirmDialog, DataTable, Field, Input, LoadingBlock, PageHeader, Select, StatusBadge, TagInput, Textarea,
} from '@/components/ui';
import { api, ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { flattenTree, indentLabel, nullify, useBrands, useCategories } from '@/lib/catalog';
import { formatDate, formatNumber, formatVnd, WEB_URL } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { safeHtml } from '@/lib/html';
import type { Product, Variant } from '@/lib/types';
import { AiCopyDialog } from './ai-copy-dialog';
import { emptyVariant, VariantDialog, type VariantForm, variantFormSchema, variantPayload } from './variant-dialog';

const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Tên tối thiểu 2 ký tự').max(200),
  slug: z.string().trim().max(220).regex(/^[a-z0-9-]*$/, 'Chỉ gồm chữ thường không dấu, số và dấu gạch'),
  shortDescription: z.string().trim().max(500),
  description: z.string().max(20000),
  categoryId: z.string().min(1, 'Vui lòng chọn danh mục'),
  brandId: z.string(),
  origin: z.string().trim().max(100),
  ingredients: z.string().trim().max(5000),
  usage: z.string().trim().max(5000),
  confirmedClaims: z.array(z.string().trim().min(1).max(300)).max(30),
  isFeatured: z.boolean(),
  seoTitle: z.string().trim().max(200),
  seoDescription: z.string().trim().max(400),
  images: z.array(z.object({ url: z.string().url('URL ảnh không hợp lệ'), alt: z.string().max(200) })).max(20, 'Tối đa 20 ảnh'),
  attributes: z.array(z.object({ name: z.string().trim().min(1, 'Nhập tên').max(80), value: z.string().trim().min(1, 'Nhập giá trị').max(300) })).max(50),
  variants: z.array(variantFormSchema),
});
type ProductForm = z.infer<typeof productFormSchema>;

const toForm = (p?: Product): ProductForm => ({
  name: p?.name ?? '',
  slug: p?.slug ?? '',
  shortDescription: p?.shortDescription ?? '',
  description: p?.description ?? '',
  categoryId: p?.categoryId ?? '',
  brandId: p?.brandId ?? '',
  origin: p?.origin ?? '',
  ingredients: p?.ingredients ?? '',
  usage: p?.usage ?? '',
  confirmedClaims: p?.confirmedClaims ?? [],
  isFeatured: p?.isFeatured ?? false,
  seoTitle: p?.seoTitle ?? '',
  seoDescription: p?.seoDescription ?? '',
  images: p?.images.map((i) => ({ url: i.url, alt: i.alt ?? '' })) ?? [],
  attributes: p?.attributes.map((a) => ({ name: a.name, value: a.value })) ?? [],
  variants: [],
});

const toPayload = (v: ProductForm) => ({
  name: v.name,
  slug: v.slug || undefined,
  shortDescription: nullify(v.shortDescription),
  description: nullify(v.description),
  categoryId: v.categoryId,
  brandId: v.brandId || null,
  origin: nullify(v.origin),
  ingredients: nullify(v.ingredients),
  usage: nullify(v.usage),
  confirmedClaims: v.confirmedClaims,
  isFeatured: v.isFeatured,
  seoTitle: nullify(v.seoTitle),
  seoDescription: nullify(v.seoDescription),
  images: v.images.map((i) => ({ url: i.url, alt: nullify(i.alt) })),
  attributes: v.attributes,
});

const variantToForm = (v: Variant): VariantForm => ({
  sku: v.sku,
  name: v.name,
  barcode: v.barcode ?? '',
  basePrice: v.basePrice,
  moq: v.moq,
  unit: v.unit,
  weightGram: v.weightGram,
  lowStockThreshold: v.lowStockThreshold,
  allowBackorder: v.allowBackorder,
  isActive: v.isActive,
  sortOrder: v.sortOrder,
  priceTiers: v.priceTiers.map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice })),
});

const TRANSITION_LABEL: Record<ProductStatus, string> = { PUBLISHED: 'Công khai', DRAFT: 'Chuyển về nháp', ARCHIVED: 'Lưu trữ' };

export function ProductEditor({ id }: Readonly<{ id?: string }>) {
  const { data, isLoading, error } = useQuery({ queryKey: ['product', id], queryFn: () => api<Product>(`/admin/products/${id}`), enabled: !!id });
  if (id && isLoading) return <LoadingBlock />;
  if (id && error) return <Alert tone="error">{errorMessage(error)}</Alert>;
  return <ProductFormView key={data?.id ?? 'new'} product={data} />;
}

function Checklist({ items }: Readonly<{ items: { ok: boolean; label: string }[] }>) {
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((c) => (
        <li key={c.label} className="flex items-center gap-2">
          {c.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-muted/50" />}
          <span className={c.ok ? '' : 'text-muted'}>{c.label}</span>
        </li>
      ))}
    </ul>
  );
}

function ProductFormView({ product }: Readonly<{ product?: Product }>) {
  const router = useRouter();
  const qc = useQueryClient();
  const { can } = useAuth();
  const isNew = !product;
  const canWrite = can(Permission.CatalogWrite) && (!isNew || can(Permission.PricingWrite));
  const categories = useCategories();
  const brands = useBrands();
  const flat = useMemo(() => flattenTree(categories.data ?? []), [categories.data]);

  const form = useForm<ProductForm>({ resolver: zodResolver(productFormSchema), defaultValues: toForm(product) });
  const { register, control, handleSubmit, formState, setValue, watch, reset } = form;
  // Pick up server changes (e.g. after variant edits) unless the user has unsaved edits. Only react to new
  // server data: re-running on form renders could reset before `isDirty` updates and wipe what was just typed.
  const synced = useRef(product);
  useEffect(() => {
    if (!product || product === synced.current) return;
    synced.current = product;
    if (!form.formState.isDirty) reset(toForm(product));
  }, [product, reset, form]);
  const e = formState.errors;
  const images = useFieldArray({ control, name: 'images' });
  const attributes = useFieldArray({ control, name: 'attributes' });
  const variants = useFieldArray({ control, name: 'variants' });

  const [picker, setPicker] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [variantEdit, setVariantEdit] = useState<{ index: number; initial: VariantForm } | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = useMut(
    async (v: ProductForm) => {
      if (!product) {
        if (!v.variants.length) throw new Error('Cần ít nhất một biến thể');
        return api<Product>('/admin/products', { method: 'POST', body: { ...toPayload(v), variants: v.variants.map(variantPayload) } });
      }
      return api<Product>(`/admin/products/${product.id}`, { method: 'PATCH', body: toPayload(v) });
    },
    {
      success: isNew ? 'Đã tạo sản phẩm (trạng thái nháp)' : 'Đã lưu sản phẩm',
      invalidate: [['products']],
      onSuccess: (p) => {
        if (!product) return router.replace(`/san-pham/${p.id}`);
        reset(toForm(p));
        qc.invalidateQueries({ queryKey: ['product', product.id] });
      },
    },
  );

  const status = useMut((s: ProductStatus) => api(`/admin/products/${product!.id}/status`, { method: 'POST', body: { status: s } }), {
    success: (_, s) => `Đã chuyển sang "${TRANSITION_LABEL[s]}"`,
    invalidate: [['products'], ['product', product?.id]],
    onError: (err) => setPublishError(err instanceof ApiError && err.code === 'PRODUCT_INCOMPLETE' ? err.message : null),
  });

  const remove = useMut(() => api(`/admin/products/${product!.id}`, { method: 'DELETE' }), {
    success: 'Đã xoá sản phẩm',
    invalidate: [['products']],
    onSuccess: () => router.replace('/san-pham'),
  });

  const shortDesc = watch('shortDescription');
  const desc = watch('description');
  const imgCount = watch('images').length;
  const checklist = product
    ? [
        { ok: !!(product.shortDescription || product.description), label: 'Có mô tả' },
        { ok: product.images.length > 0, label: 'Có ít nhất 1 ảnh' },
        { ok: product.variants.some((v) => v.isActive), label: 'Có biến thể đang bán' },
      ]
    : [
        { ok: !!(shortDesc || desc), label: 'Có mô tả' },
        { ok: imgCount > 0, label: 'Có ít nhất 1 ảnh' },
        { ok: variants.fields.length > 0, label: 'Có biến thể' },
      ];

  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v), () => toast.error('Vui lòng kiểm tra các trường bị lỗi'))} noValidate>
      <PageHeader
        back="/san-pham"
        title={product ? product.name : 'Thêm sản phẩm'}
        badge={product && <StatusBadge kind="product" status={product.status} />}
        description={product ? `Cập nhật ${formatDate(product.updatedAt, true)}` : 'Sản phẩm mới luôn ở trạng thái nháp cho đến khi công khai'}
        actions={
          <>
            {product?.status === 'PUBLISHED' && (
              <a href={`${WEB_URL}/san-pham/${product.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-brand-600">
                Xem trên web <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {product && can(Permission.MarketingWrite) && (
              <Button variant="secondary" onClick={() => setAiOpen(true)}>
                <PenLine className="h-4 w-4" /> AI viết mô tả
              </Button>
            )}
            {canWrite && (
              <Button type="submit" loading={save.isPending} disabled={!isNew && !formState.isDirty}>
                {isNew ? 'Tạo sản phẩm' : 'Lưu thay đổi'}
              </Button>
            )}
          </>
        }
      />
      {publishError && (
        <Alert tone="error" title="Chưa thể công khai" className="mb-4">
          {publishError}
        </Alert>
      )}
      <fieldset disabled={!canWrite} className="grid min-w-0 gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <Card>
            <CardHeader title="Thông tin chung" />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label="Tên sản phẩm" required error={e.name?.message} className="sm:col-span-2">
                <Input {...register('name')} aria-invalid={!!e.name} />
              </Field>
              <Field label="Đường dẫn (slug)" error={e.slug?.message} hint="Để trống để tạo tự động từ tên">
                <Input {...register('slug')} placeholder="vd: dau-goi-thao-moc" />
              </Field>
              <Field label="Xuất xứ" error={e.origin?.message}>
                <Input {...register('origin')} />
              </Field>
              <Field label="Mô tả ngắn" error={e.shortDescription?.message} hint={`${shortDesc.length}/500`} className="sm:col-span-2">
                <Textarea rows={2} {...register('shortDescription')} />
              </Field>
              <Field label="Mô tả chi tiết" error={e.description?.message} className="sm:col-span-2">
                <Controller control={control} name="description" render={({ field }) => <RichTextEditor value={field.value} onChange={field.onChange} />} />
              </Field>
              <Field label="Thành phần" error={e.ingredients?.message}>
                <Textarea rows={3} {...register('ingredients')} />
              </Field>
              <Field label="Hướng dẫn sử dụng" error={e.usage?.message}>
                <Textarea rows={3} {...register('usage')} />
              </Field>
              <Field label="Công dụng đã xác nhận" className="sm:col-span-2" hint="Chỉ những công dụng có căn cứ (giấy tờ NCC). AI chỉ được dùng các công dụng này.">
                <Controller control={control} name="confirmedClaims" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="Nhập công dụng rồi nhấn Enter" />} />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Hình ảnh"
              description="Ảnh đầu tiên là ảnh đại diện"
              actions={
                <Button size="sm" variant="secondary" onClick={() => setPicker(true)}>
                  <ImagePlus className="h-3.5 w-3.5" /> Thêm ảnh
                </Button>
              }
            />
            <CardBody>
              {e.images?.message && <p className="mb-2 text-xs text-red-600">{e.images.message}</p>}
              {!images.fields.length ? (
                <p className="text-sm text-muted">Chưa có ảnh. Sản phẩm cần ít nhất 1 ảnh để công khai.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {images.fields.map((f, i) => (
                    <div key={f.id} className="rounded-lg border border-line p-2">
                      <div className="relative aspect-square overflow-hidden rounded-md bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={watch(`images.${i}.url`)} alt="" className="h-full w-full object-cover" />
                        {i === 0 && (
                          <Badge tone="pink" className="absolute top-1.5 left-1.5">
                            Ảnh chính
                          </Badge>
                        )}
                      </div>
                      <Input className="mt-2 h-8 text-xs" placeholder="Mô tả ảnh (alt)" aria-label="Mô tả ảnh" {...register(`images.${i}.alt`)} />
                      <div className="mt-1.5 flex justify-between">
                        <div className="flex">
                          <Button size="icon" variant="ghost" aria-label="Lên trước" disabled={i === 0} onClick={() => images.move(i, i - 1)}>
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" aria-label="Ra sau" disabled={i === images.fields.length - 1} onClick={() => images.move(i, i + 1)}>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Button size="icon" variant="ghost" aria-label="Xoá ảnh" onClick={() => images.remove(i)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Thuộc tính"
              description="VD: Loại da phù hợp, Dung tích, Hạn sử dụng"
              actions={
                <Button size="sm" variant="secondary" onClick={() => attributes.append({ name: '', value: '' })}>
                  <Plus className="h-3.5 w-3.5" /> Thêm thuộc tính
                </Button>
              }
            />
            <CardBody className="space-y-2">
              {!attributes.fields.length && <p className="text-sm text-muted">Chưa có thuộc tính.</p>}
              {attributes.fields.map((f, i) => (
                <div key={f.id} className="flex items-start gap-2">
                  <Field className="w-1/3" error={e.attributes?.[i]?.name?.message}>
                    <Input placeholder="Tên" aria-label="Tên thuộc tính" {...register(`attributes.${i}.name`)} />
                  </Field>
                  <Field className="flex-1" error={e.attributes?.[i]?.value?.message}>
                    <Input placeholder="Giá trị" aria-label="Giá trị thuộc tính" {...register(`attributes.${i}.value`)} />
                  </Field>
                  <Button size="icon" variant="ghost" aria-label="Xoá thuộc tính" onClick={() => attributes.remove(i)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardBody>
          </Card>

          {isNew && (
            <Card>
              <CardHeader
                title="Biến thể & giá sỉ"
                description="Mỗi quy cách/dung tích là một biến thể có SKU, giá, MOQ và bậc giá riêng"
                actions={
                  <Button size="sm" variant="secondary" onClick={() => setVariantEdit({ index: -1, initial: emptyVariant() })}>
                    <Plus className="h-3.5 w-3.5" /> Thêm biến thể
                  </Button>
                }
              />
              <DataTable
                rows={variants.fields.map((f, i) => ({ ...f, _i: i }))}
                rowKey={(r) => r.id}
                empty={<p className="px-5 py-6 text-sm text-muted">Chưa có biến thể – cần ít nhất một biến thể.</p>}
                columns={[
                  { key: 'sku', header: 'SKU', render: (r) => <span className="font-medium uppercase">{r.sku}</span> },
                  { key: 'n', header: 'Quy cách', render: (r) => r.name },
                  { key: 'p', header: 'Giá sỉ', render: (r) => (r.basePrice == null ? <Badge>Liên hệ</Badge> : formatVnd(r.basePrice)) },
                  { key: 'm', header: 'MOQ', render: (r) => `${r.moq} ${r.unit}` },
                  { key: 't', header: 'Bậc giá', render: (r) => r.priceTiers.length || '—' },
                  {
                    key: 'a',
                    header: '',
                    className: 'text-right',
                    render: (r) => (
                      <div className="flex justify-end">
                        <Button size="icon" variant="ghost" aria-label="Sửa biến thể" onClick={() => setVariantEdit({ index: r._i, initial: form.getValues(`variants.${r._i}`) })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" aria-label="Xoá biến thể" onClick={() => variants.remove(r._i)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    ),
                  },
                ]}
              />
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader title={product ? 'Trạng thái hiển thị' : 'Điều kiện công khai'} />
            <CardBody className="space-y-3">
              {product && (
                <div className="flex items-center justify-between">
                  <StatusBadge kind="product" status={product.status} />
                  {product.publishedAt && <span className="text-xs text-muted">Công khai từ {formatDate(product.publishedAt)}</span>}
                </div>
              )}
              <Checklist items={checklist} />
              {product && can(Permission.CatalogPublish) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {PRODUCT_TRANSITIONS[product.status].map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={s === 'PUBLISHED' ? 'primary' : 'outline'}
                      loading={status.isPending && status.variables === s}
                      onClick={() => {
                        if (formState.isDirty) return void toast.warning('Vui lòng lưu thay đổi trước khi đổi trạng thái');
                        setPublishError(null);
                        status.mutate(s);
                      }}
                    >
                      {TRANSITION_LABEL[s]}
                    </Button>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Phân loại" />
            <CardBody className="space-y-4">
              <Field label="Danh mục" required error={e.categoryId?.message}>
                <Select {...register('categoryId')} aria-invalid={!!e.categoryId}>
                  <option value="">— Chọn danh mục —</option>
                  {flat.map((c) => (
                    <option key={c.id} value={c.id}>
                      {indentLabel(c)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Thương hiệu">
                <Select {...register('brandId')}>
                  <option value="">— Không có —</option>
                  {brands.data?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Checkbox label="Sản phẩm nổi bật" {...register('isFeatured')} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="SEO" />
            <CardBody className="space-y-4">
              <Field label="Tiêu đề SEO" error={e.seoTitle?.message} hint={`${watch('seoTitle').length}/65 ký tự khuyến nghị`}>
                <Input {...register('seoTitle')} />
              </Field>
              <Field label="Mô tả SEO" error={e.seoDescription?.message} hint={`${watch('seoDescription').length}/160 ký tự khuyến nghị`}>
                <Textarea rows={3} {...register('seoDescription')} />
              </Field>
            </CardBody>
          </Card>
          {product && can(Permission.CatalogWrite) && (
            <Card>
              <CardBody className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Xoá sản phẩm</p>
                  <p className="text-xs text-muted">Xoá mềm – dữ liệu đơn hàng cũ vẫn được giữ</p>
                </div>
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => setConfirmDelete(true)}>
                  Xoá
                </Button>
              </CardBody>
            </Card>
          )}
        </div>
      </fieldset>

      {product && <VariantsPanel product={product} />}

      <MediaPicker open={picker} multiple onClose={() => setPicker(false)} onSelect={(urls) => urls.forEach((url) => images.append({ url, alt: watch('name') }))} />
      {product && (
        <AiCopyDialog
          productId={product.id}
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          onApply={(d) => {
            const opts = { shouldDirty: true, shouldValidate: true } as const;
            setValue('shortDescription', d.shortDescription.slice(0, 500), opts);
            setValue('description', safeHtml(d.descriptionHtml), opts);
            setValue('seoTitle', d.seoTitle.slice(0, 200), opts);
            setValue('seoDescription', d.seoDescription.slice(0, 400), opts);
            toast.success('Đã áp dụng bản nháp AI – kiểm tra rồi bấm "Lưu thay đổi"');
          }}
        />
      )}
      {variantEdit && (
        <VariantDialog
          open
          title={variantEdit.index < 0 ? 'Thêm biến thể' : 'Sửa biến thể'}
          initial={variantEdit.initial}
          onClose={() => setVariantEdit(null)}
          onSubmit={(v) => {
            const dup = form.getValues('variants').some((x, i) => i !== variantEdit.index && x.sku.toUpperCase() === v.sku.toUpperCase());
            if (dup) return void toast.error('SKU bị trùng với biến thể khác');
            if (variantEdit.index < 0) variants.append(v);
            else variants.update(variantEdit.index, v);
            setVariantEdit(null);
          }}
        />
      )}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate()}
        loading={remove.isPending}
        danger
        title="Xoá sản phẩm?"
        message="Sản phẩm sẽ bị ẩn khỏi cửa hàng và danh sách quản trị. Đơn hàng cũ vẫn giữ nguyên thông tin."
        confirmText="Xoá sản phẩm"
      />
    </form>
  );
}

function VariantsPanel({ product }: Readonly<{ product: Product }>) {
  const { can } = useAuth();
  const canPrice = can(Permission.CatalogWrite, Permission.PricingWrite);
  const showCost = can(Permission.CostView);
  const [edit, setEdit] = useState<{ variant?: Variant } | null>(null);
  const [del, setDel] = useState<Variant | null>(null);
  const invalidate = [['product', product.id], ['products'], ['inventory']];
  const saveV = useMut(
    (v: VariantForm) =>
      edit?.variant
        ? api(`/admin/variants/${edit.variant.id}`, { method: 'PATCH', body: variantPayload(v) })
        : api(`/admin/products/${product.id}/variants`, { method: 'POST', body: variantPayload(v) }),
    { success: 'Đã lưu biến thể', invalidate, onSuccess: () => setEdit(null) },
  );
  const delV = useMut((id: string) => api(`/admin/variants/${id}`, { method: 'DELETE' }), { success: 'Đã xoá biến thể', invalidate, onSuccess: () => setDel(null) });

  const preferredCost = (v: Variant) => {
    const items = v.supplyItems ?? [];
    return items.find((s) => s.isPreferred) ?? [...items].sort((a, b) => a.costPrice - b.costPrice)[0];
  };

  return (
    <Card className="mt-5">
      <CardHeader
        title="Biến thể & giá sỉ"
        description="Lưu ngay khi bấm Lưu biến thể. Mọi thay đổi giá được ghi nhật ký."
        actions={
          canPrice && (
            <Button size="sm" variant="secondary" onClick={() => setEdit({})}>
              <Plus className="h-3.5 w-3.5" /> Thêm biến thể
            </Button>
          )
        }
      />
      <DataTable
        rows={product.variants}
        rowKey={(v) => v.id}
        columns={[
          { key: 'sku', header: 'SKU', render: (v) => <span className="font-medium">{v.sku}</span> },
          { key: 'name', header: 'Quy cách', render: (v) => v.name },
          { key: 'price', header: 'Giá sỉ', render: (v) => (v.basePrice == null ? <Badge>Liên hệ</Badge> : <span className="tabular-nums">{formatVnd(v.basePrice)}</span>) },
          { key: 'moq', header: 'MOQ', render: (v) => `${v.moq} ${v.unit}` },
          {
            key: 'tiers',
            header: 'Bậc giá',
            render: (v) =>
              v.priceTiers.length ? (
                <div className="flex flex-wrap gap-1">
                  {v.priceTiers.map((t) => (
                    <span key={t.minQty} className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] text-brand-800">
                      ≥{t.minQty}: {formatVnd(t.unitPrice)}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-muted">—</span>
              ),
          },
          ...(showCost
            ? [
                {
                  key: 'cost',
                  header: 'Giá nhập (nội bộ)',
                  render: (v: Variant) => {
                    const c = preferredCost(v);
                    return c ? (
                      <span className="text-xs">
                        <span className="font-medium tabular-nums">{formatVnd(c.costPrice)}</span>
                        <span className="block text-muted">{c.supplier?.name}</span>
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    );
                  },
                },
              ]
            : []),
          {
            key: 'stock',
            header: 'Tồn / giữ',
            render: (v) => (
              <span className="tabular-nums">
                {formatNumber(v.stockOnHand)} / {formatNumber(v.stockReserved)}
              </span>
            ),
          },
          { key: 'active', header: 'Trạng thái', render: (v) => (v.isActive ? <Badge tone="green">Đang bán</Badge> : <Badge>Ngừng</Badge>) },
          {
            key: 'actions',
            header: '',
            className: 'text-right',
            render: (v) =>
              canPrice && (
                <div className="flex justify-end">
                  <Button size="icon" variant="ghost" aria-label={`Sửa ${v.sku}`} onClick={() => setEdit({ variant: v })}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Xoá ${v.sku}`} onClick={() => setDel(v)}>
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              ),
          },
        ]}
      />
      {edit && (
        <VariantDialog
          open
          title={edit.variant ? `Sửa biến thể ${edit.variant.sku}` : 'Thêm biến thể'}
          initial={edit.variant ? variantToForm(edit.variant) : emptyVariant()}
          saving={saveV.isPending}
          onClose={() => setEdit(null)}
          onSubmit={(v) => saveV.mutate(v)}
        />
      )}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        onConfirm={() => del && delV.mutate(del.id)}
        loading={delV.isPending}
        danger
        title={`Xoá biến thể ${del?.sku ?? ''}?`}
        message="Biến thể bị ẩn (xoá mềm). Không thể xoá biến thể cuối cùng hoặc biến thể đang giữ hàng cho đơn."
        confirmText="Xoá"
      />
    </Card>
  );
}
