'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, ConfirmDialog, DataTable, DescriptionList, Dialog, EmptyState, Field, Input, LoadingBlock, PageHeader, Textarea } from '@/components/ui';
import { VariantPicker, type PickedVariant } from '@/components/variant-picker';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { nullify } from '@/lib/catalog';
import { formatVnd } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { Supplier, SupplyItem } from '@/lib/types';
import { SupplierDialog } from '../_supplier-dialog';

const itemSchema = z.object({
  supplierSku: z.string().trim().max(64),
  costPrice: z.number({ error: 'Nhập giá nhập' }).int().nonnegative('Giá ≥ 0'),
  moq: z.number({ error: 'Nhập MOQ' }).int().positive('MOQ ≥ 1'),
  leadTimeDays: z.number().int().nonnegative('≥ 0').nullable(),
  isPreferred: z.boolean(),
  note: z.string().trim().max(1000),
});
type ItemValues = z.infer<typeof itemSchema>;

function ItemDialog({ supplierId, editing, existing, onClose }: { supplierId: string; editing?: SupplyItem; existing: string[]; onClose: () => void }) {
  const [variant, setVariant] = useState<PickedVariant | null>(null);
  const [picker, setPicker] = useState(false);
  const { register, handleSubmit, formState } = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      supplierSku: editing?.supplierSku ?? '',
      costPrice: editing?.costPrice ?? NaN,
      moq: editing?.moq ?? 1,
      leadTimeDays: editing?.leadTimeDays ?? null,
      isPreferred: editing?.isPreferred ?? false,
      note: editing?.note ?? '',
    },
  });
  const save = useMut(
    (v: ItemValues) => {
      const body = { ...v, supplierSku: nullify(v.supplierSku), note: nullify(v.note) };
      if (editing) return api(`/admin/supply-items/${editing.id}`, { method: 'PATCH', body });
      if (!variant) throw new Error('Vui lòng chọn biến thể sản phẩm');
      return api(`/admin/suppliers/${supplierId}/items`, { method: 'POST', body: { ...body, variantId: variant.id } });
    },
    { success: 'Đã lưu mặt hàng', invalidate: [['supplier', supplierId], ['product']], onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      title={editing ? `Sửa mặt hàng ${editing.variant?.sku ?? ''}` : 'Thêm mặt hàng cung cấp'}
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
        <Field label="Biến thể sản phẩm" required className="sm:col-span-2">
          {editing ? (
            <p className="text-sm">
              {editing.variant?.product.name} · <span className="text-muted">{editing.variant?.sku}</span>
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-sm">
                {variant ? (
                  <>
                    {variant.productName} · <span className="text-muted">{variant.sku} ({variant.name})</span>
                  </>
                ) : (
                  <span className="text-muted">Chưa chọn</span>
                )}
              </div>
              <Button variant="outline" onClick={() => setPicker(true)}>
                Chọn
              </Button>
            </div>
          )}
        </Field>
        <Field label="Giá nhập (VND)" required error={e.costPrice?.message}>
          <Input type="number" min={0} {...register('costPrice', { valueAsNumber: true })} />
        </Field>
        <Field label="Mã hàng của NCC" error={e.supplierSku?.message}>
          <Input {...register('supplierSku')} />
        </Field>
        <Field label="MOQ nhập" required error={e.moq?.message}>
          <Input type="number" min={1} {...register('moq', { valueAsNumber: true })} />
        </Field>
        <Field label="Thời gian giao (ngày)" error={e.leadTimeDays?.message}>
          <Input type="number" min={0} {...register('leadTimeDays', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })} />
        </Field>
        <Field label="Ghi chú" className="sm:col-span-2">
          <Textarea rows={2} {...register('note')} />
        </Field>
        <Checkbox label="Nhà cung cấp ưu tiên cho biến thể này" {...register('isPreferred')} />
      </form>
      <VariantPicker open={picker} onClose={() => setPicker(false)} onPick={setVariant} exclude={existing} />
    </Dialog>
  );
}

export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const { data, isLoading, error } = useQuery({ queryKey: ['supplier', id], queryFn: () => api<Supplier>(`/admin/suppliers/${id}`), enabled: can(Permission.CostView) });
  const [edit, setEdit] = useState(false);
  const [item, setItem] = useState<{ editing?: SupplyItem } | null>(null);
  const [del, setDel] = useState<SupplyItem | null>(null);
  const remove = useMut((itemId: string) => api(`/admin/supply-items/${itemId}`, { method: 'DELETE' }), { success: 'Đã xoá mặt hàng', invalidate: [['supplier', id]], onSuccess: () => setDel(null) });
  const canWrite = can(Permission.SupplierWrite);

  return (
    <RequirePerm perm={[Permission.SupplierRead, Permission.CostView]}>
      {isLoading ? (
        <LoadingBlock />
      ) : error || !data ? (
        <Alert tone="error">{errorMessage(error)}</Alert>
      ) : (
        <>
          <PageHeader
            back="/nha-cung-cap"
            title={data.name}
            badge={data.isActive ? <Badge tone="green">Đang hợp tác</Badge> : <Badge>Ngừng</Badge>}
            description={`Mã ${data.code}`}
            actions={
              canWrite && (
                <Button variant="outline" onClick={() => setEdit(true)}>
                  <Pencil className="h-4 w-4" /> Sửa thông tin
                </Button>
              )
            }
          />
          <div className="grid gap-5 xl:grid-cols-3">
            <Card>
              <CardHeader title="Thông tin liên hệ" />
              <CardBody>
                <DescriptionList
                  items={[
                    ['Người liên hệ', data.contactName],
                    ['Điện thoại', data.phone],
                    ['Email', data.email],
                    ['Mã số thuế', data.taxCode],
                    ['Địa chỉ', data.address],
                    ['Ghi chú', data.note && <span className="whitespace-pre-line">{data.note}</span>],
                  ]}
                />
              </CardBody>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader
                title="Mặt hàng cung cấp"
                description="Giá nhập là dữ liệu nội bộ, không bao giờ hiển thị cho khách"
                actions={
                  canWrite && (
                    <Button size="sm" variant="secondary" onClick={() => setItem({})}>
                      <Plus className="h-3.5 w-3.5" /> Thêm mặt hàng
                    </Button>
                  )
                }
              />
              <DataTable
                rows={data.supplyItems}
                rowKey={(i) => i.id}
                empty={<EmptyState title="Chưa có mặt hàng" />}
                columns={[
                  {
                    key: 'v',
                    header: 'Sản phẩm',
                    cell: (i) => (
                      <div>
                        <Link href={`/san-pham/${i.variant?.product.id}`} className="font-medium hover:text-brand-700">
                          {i.variant?.product.name}
                        </Link>
                        <span className="block text-xs text-muted">
                          {i.variant?.sku} · {i.variant?.name}
                          {i.supplierSku && ` · Mã NCC: ${i.supplierSku}`}
                        </span>
                      </div>
                    ),
                  },
                  { key: 'cost', header: 'Giá nhập', cell: (i) => <span className="font-medium tabular-nums">{formatVnd(i.costPrice)}</span> },
                  { key: 'sell', header: 'Giá bán sỉ', cell: (i) => <span className="text-muted tabular-nums">{formatVnd(i.variant?.basePrice)}</span> },
                  {
                    key: 'margin',
                    header: 'Biên LN',
                    cell: (i) => {
                      const sell = i.variant?.basePrice;
                      if (!sell) return '—';
                      const pct = ((sell - i.costPrice) / sell) * 100;
                      return <span className={pct < 10 ? 'text-red-600' : 'text-emerald-700'}>{pct.toFixed(1)}%</span>;
                    },
                  },
                  { key: 'moq', header: 'MOQ', cell: (i) => i.moq },
                  { key: 'lead', header: 'Giao', cell: (i) => (i.leadTimeDays != null ? `${i.leadTimeDays} ngày` : '—') },
                  {
                    key: 'pref',
                    header: 'Ưu tiên',
                    cell: (i) => (i.isPreferred ? <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-label="Ưu tiên" /> : null),
                  },
                  {
                    key: 'a',
                    header: '',
                    className: 'text-right',
                    cell: (i) =>
                      canWrite && (
                        <div className="flex justify-end">
                          <Button size="icon" variant="ghost" aria-label="Sửa" onClick={() => setItem({ editing: i })}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" aria-label="Xoá" onClick={() => setDel(i)}>
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </div>
                      ),
                  },
                ]}
              />
            </Card>
          </div>
          {edit && <SupplierDialog editing={data} onClose={() => setEdit(false)} />}
          {item && <ItemDialog supplierId={data.id} editing={item.editing} existing={data.supplyItems?.map((i) => i.variantId) ?? []} onClose={() => setItem(null)} />}
          <ConfirmDialog
            open={!!del}
            onClose={() => setDel(null)}
            onConfirm={() => del && remove.mutate(del.id)}
            loading={remove.isPending}
            danger
            title="Xoá mặt hàng khỏi nhà cung cấp?"
            confirmText="Xoá"
          />
        </>
      )}
    </RequirePerm>
  );
}
