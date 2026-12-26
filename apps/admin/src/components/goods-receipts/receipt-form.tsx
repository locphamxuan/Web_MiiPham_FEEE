'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { CopyPlus, PackagePlus, Plus, Save, Send, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { type FieldErrors, useFieldArray, useForm, type UseFormRegister, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { type GoodsReceiptInput, goodsReceiptSchema } from '@b2b/shared';
import { Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Select, Textarea } from '@/components/ui';
import { VariantPicker } from '@/components/variant-picker';
import { api, errorMessage } from '@/lib/api';
import { formatNumber, formatVnd, toDateInput } from '@/lib/format';
import { RECEIPT_VIEWS, RECEIPTS_KEY } from '@/lib/goods-receipts';
import { useMut } from '@/lib/hooks';
import type { GoodsReceipt } from '@/lib/types';

type VariantInfo = { productName: string; variantName: string; sku: string };

const emptyToNull = (v: string | null) => v || null;
const day = (iso: string | null) => iso?.slice(0, 10) ?? null;
const lineTotal = (qty: number, unitCost: number) => (Number.isFinite(qty * unitCost) ? qty * unitCost : 0);

function toValues(receipt?: GoodsReceipt): GoodsReceiptInput {
  if (!receipt) return { supplierId: null, referenceNo: null, arrivalDate: toDateInput(new Date()), note: null, items: [] };
  return {
    supplierId: receipt.supplier?.id ?? null,
    referenceNo: receipt.referenceNo,
    arrivalDate: receipt.arrivalDate.slice(0, 10),
    note: receipt.note,
    items: receipt.items.map((i) => ({
      variantId: i.variantId,
      lotNumber: i.lotNumber,
      manufactureDate: day(i.manufactureDate),
      expiryDate: day(i.expiryDate),
      qty: i.qty,
      unitCost: i.unitCost,
      note: i.note,
    })),
  };
}

type LotCardProps = Readonly<{
  index: number;
  info: VariantInfo | undefined;
  total: number;
  register: UseFormRegister<GoodsReceiptInput>;
  errors: NonNullable<FieldErrors<GoodsReceiptInput>['items']>[number];
  onDuplicate: () => void;
  onRemove: () => void;
}>;

function LotCard({ index, info, total, register, errors: e, onDuplicate, onRemove }: LotCardProps) {
  const id = (name: string) => `lot-${index}-${name}`;
  return (
    <li className="animate-rise rounded-xl border border-line bg-white p-4 transition-[border-color,box-shadow] focus-within:border-brand-300 focus-within:shadow-md focus-within:shadow-brand-900/5">
      <div className="mb-3 flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-semibold text-brand-700 tabular-nums">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{info?.productName}</p>
          <p className="truncate text-xs text-muted">
            {info?.sku} · {info?.variantName}
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={onDuplicate} title="Thêm lô khác của cùng sản phẩm">
          <CopyPlus className="h-3.5 w-3.5" /> Thêm lô
        </Button>
        <Button size="icon" variant="ghost" onClick={onRemove} aria-label={`Xoá lô ${index + 1}`}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Số lô" required htmlFor={id('lot')} error={e?.lotNumber?.message}>
          <Input id={id('lot')} autoComplete="off" aria-invalid={!!e?.lotNumber} {...register(`items.${index}.lotNumber`)} />
        </Field>
        <Field label="Ngày sản xuất" htmlFor={id('mfg')} error={e?.manufactureDate?.message}>
          <Input id={id('mfg')} type="date" {...register(`items.${index}.manufactureDate`, { setValueAs: emptyToNull })} />
        </Field>
        <Field label="Hạn sử dụng" htmlFor={id('exp')} error={e?.expiryDate?.message}>
          <Input id={id('exp')} type="date" aria-invalid={!!e?.expiryDate} {...register(`items.${index}.expiryDate`, { setValueAs: emptyToNull })} />
        </Field>
        <Field label="Số lượng" required htmlFor={id('qty')} error={e?.qty?.message}>
          <Input id={id('qty')} type="number" inputMode="numeric" min={1} aria-invalid={!!e?.qty} {...register(`items.${index}.qty`, { valueAsNumber: true })} />
        </Field>
        <Field label="Giá nhập (đ)" required htmlFor={id('cost')} error={e?.unitCost?.message}>
          <Input id={id('cost')} type="number" inputMode="numeric" min={0} aria-invalid={!!e?.unitCost} {...register(`items.${index}.unitCost`, { valueAsNumber: true })} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Input
          aria-label={`Ghi chú lô ${index + 1}`}
          placeholder="Ghi chú lô (tình trạng, quy cách…)"
          className="min-w-48 flex-1"
          {...register(`items.${index}.note`, { setValueAs: emptyToNull })}
        />
        <p className="text-sm text-muted">
          Thành tiền <span className="font-semibold text-ink tabular-nums">{formatVnd(total)}</span>
        </p>
      </div>
    </li>
  );
}

/** Create/edit a batch of goods, then keep it as a draft or send it to the reviewer. */
export function ReceiptForm({ receipt }: Readonly<{ receipt?: GoodsReceipt }>) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [infos, setInfos] = useState<Record<string, VariantInfo>>(() => Object.fromEntries(receipt?.items.map((i) => [i.variantId, i]) ?? []));
  const suppliers = useQuery({ queryKey: [...RECEIPTS_KEY, 'suppliers'], queryFn: () => api<{ id: string; name: string }[]>('/admin/goods-receipts/options/suppliers') });
  const { register, control, handleSubmit, formState, getValues } = useForm<GoodsReceiptInput>({ resolver: zodResolver(goodsReceiptSchema), defaultValues: toValues(receipt) });
  const { fields, append, insert, remove } = useFieldArray({ control, name: 'items' });
  const items = useWatch({ control, name: 'items' });
  const totals = items.map((i) => lineTotal(i.qty, i.unitCost));
  const e = formState.errors;

  const save = useMut(
    async ({ values, submit }: { values: GoodsReceiptInput; submit: boolean }) => {
      const saved = receipt
        ? await api<GoodsReceipt>(`/admin/goods-receipts/${receipt.id}`, { method: 'PUT', body: values })
        : await api<GoodsReceipt>('/admin/goods-receipts', { method: 'POST', body: values });
      let submitError: string | undefined;
      if (submit) {
        // The batch is already saved: a refused submit must lead to that draft, not to a second copy of it.
        await api(`/admin/goods-receipts/${saved.id}/submit`, { method: 'POST' }).catch((err: unknown) => {
          submitError = errorMessage(err);
        });
      }
      return { saved, submit, submitError };
    },
    {
      invalidate: RECEIPT_VIEWS.all,
      onSuccess: ({ saved, submit, submitError }) => {
        if (submitError) toast.error(`Đã lưu nháp nhưng chưa gửi được: ${submitError}`);
        else toast.success(submit ? `Đã gửi ${saved.code} cho quản lý duyệt` : `Đã lưu nháp ${saved.code}`);
        router.push(`/nhap-hang/${saved.id}`);
      },
    },
  );
  const submitAs = (submit: boolean) => handleSubmit((values) => save.mutate({ values, submit }));
  const pending = (submit: boolean) => save.isPending && save.variables?.submit === submit;
  const itemsError = e.items?.root?.message ?? e.items?.message;

  return (
    <form onSubmit={submitAs(true)} noValidate className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <Card>
          <CardHeader title="Thông tin lô hàng" />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Field label="Nhà cung cấp" htmlFor="supplier" error={e.supplierId?.message}>
              {/* Remount once options arrive so the saved supplier is selected. */}
              <Select id="supplier" key={suppliers.isSuccess ? 'ready' : 'loading'} {...register('supplierId', { setValueAs: emptyToNull })}>
                <option value="">— Chưa chọn —</option>
                {suppliers.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Số hoá đơn / phiếu giao" htmlFor="ref" error={e.referenceNo?.message}>
              <Input id="ref" autoComplete="off" {...register('referenceNo', { setValueAs: emptyToNull })} />
            </Field>
            <Field label="Ngày hàng về" required htmlFor="arrival" error={e.arrivalDate?.message}>
              <Input id="arrival" type="date" {...register('arrivalDate')} />
            </Field>
            <Field label="Ghi chú cho quản lý" htmlFor="note" className="sm:col-span-3" error={e.note?.message}>
              <Textarea id="note" rows={2} {...register('note', { setValueAs: emptyToNull })} />
            </Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Sản phẩm trong lô"
            description="Cùng một sản phẩm có nhiều số lô / hạn dùng thì khai mỗi lô một dòng"
            actions={
              <Button size="sm" variant="secondary" onClick={() => setPicking(true)}>
                <Plus className="h-3.5 w-3.5" /> Thêm sản phẩm
              </Button>
            }
          />
          <CardBody>
            {fields.length ? (
              <ul className="space-y-3">
                {fields.map((f, i) => (
                  <LotCard
                    key={f.id}
                    index={i}
                    info={infos[f.variantId]}
                    total={totals[i] ?? 0}
                    register={register}
                    errors={e.items?.[i]}
                    onDuplicate={() => insert(i + 1, { ...getValues(`items.${i}`), lotNumber: '', manufactureDate: null, expiryDate: null, qty: Number.NaN, note: null })}
                    onRemove={() => remove(i)}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<PackagePlus />}
                title="Chưa có sản phẩm nào"
                description="Chọn sản phẩm, rồi điền số lô, hạn dùng, số lượng và giá nhập."
                action={<Button onClick={() => setPicking(true)}>Thêm sản phẩm</Button>}
              />
            )}
            {itemsError && (
              <p role="alert" className="mt-3 text-xs text-red-600">
                {itemsError}
              </p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="xl:sticky xl:top-20">
        <CardHeader title="Tổng kết" />
        <CardBody className="space-y-4">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Số lô</dt>
              <dd className="font-medium tabular-nums">{fields.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Tổng số lượng</dt>
              <dd className="font-medium tabular-nums">{formatNumber(items.reduce((sum, i) => sum + (i.qty || 0), 0))}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-2">
              <dt className="text-muted">Tạm tính</dt>
              <dd className="text-lg font-semibold text-brand-700 tabular-nums">{formatVnd(totals.reduce((a, b) => a + b, 0))}</dd>
            </div>
          </dl>
          <div className="space-y-2">
            <Button type="submit" className="sheen w-full" loading={pending(true)} disabled={save.isPending}>
              <Send className="h-4 w-4" /> Gửi quản lý duyệt
            </Button>
            <Button variant="outline" className="w-full" loading={pending(false)} disabled={save.isPending} onClick={submitAs(false)}>
              <Save className="h-4 w-4" /> Lưu nháp
            </Button>
          </div>
          <p className="text-xs text-muted">Hàng chỉ được cộng vào tồn kho sau khi quản lý duyệt.</p>
        </CardBody>
      </Card>

      <VariantPicker
        open={picking}
        source="receipt"
        onClose={() => setPicking(false)}
        onPick={(v) => {
          setInfos((s) => ({ ...s, [v.id]: { productName: v.productName, variantName: v.name, sku: v.sku } }));
          append({ variantId: v.id, lotNumber: '', manufactureDate: null, expiryDate: null, qty: Number.NaN, unitCost: Number.NaN, note: null });
        }}
      />
    </form>
  );
}
