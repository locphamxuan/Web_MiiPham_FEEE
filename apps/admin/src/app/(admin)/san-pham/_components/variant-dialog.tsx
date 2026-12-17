'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { resolveUnitPrice, validatePriceTiers } from '@b2b/shared';
import { Button, Checkbox, Dialog, Field, Input } from '@/components/ui';
import { formatVnd } from '@/lib/format';

export const TIER_ERRORS: Record<string, string> = {
  DUPLICATE_MIN_QTY: 'Bậc giá bị trùng số lượng',
  NON_DECREASING_PRICE: 'Giá ở bậc số lượng cao hơn phải thấp hơn',
  TIER_BELOW_MOQ: 'Số lượng của bậc giá phải ≥ MOQ',
  INVALID_VALUE: 'Giá trị bậc giá không hợp lệ',
  TIER_NOT_CHEAPER_THAN_BASE: 'Giá bậc phải thấp hơn giá cơ bản',
};

const int = (msg = 'Nhập số nguyên ≥ 0') => z.number({ error: msg }).int(msg).nonnegative(msg);

export const variantFormSchema = z
  .object({
    sku: z.string().trim().min(2, 'SKU tối thiểu 2 ký tự').max(64).regex(/^[A-Za-z0-9._-]+$/, 'SKU chỉ gồm chữ, số, dấu chấm, gạch'),
    name: z.string().trim().min(1, 'Nhập quy cách / dung tích').max(120),
    barcode: z.string().trim().max(64),
    basePrice: int().nullable(),
    moq: z.number({ error: 'Nhập MOQ' }).int().positive('MOQ phải ≥ 1'),
    unit: z.string().trim().min(1, 'Nhập đơn vị').max(30),
    weightGram: int().nullable(),
    lowStockThreshold: int(),
    allowBackorder: z.boolean(),
    isActive: z.boolean(),
    sortOrder: z.number({ error: 'Nhập số' }).int(),
    priceTiers: z.array(z.object({ minQty: z.number({ error: 'Nhập số lượng' }).int().positive('≥ 1'), unitPrice: int('Nhập giá') })).max(20),
  })
  .superRefine((v, ctx) => {
    if (v.basePrice == null && v.priceTiers.length) ctx.addIssue({ code: 'custom', path: ['priceTiers'], message: 'Biến thể "liên hệ giá" không thể có bậc giá' });
    const err = validatePriceTiers({ basePrice: v.basePrice, moq: v.moq, tiers: v.priceTiers });
    if (err) ctx.addIssue({ code: 'custom', path: ['priceTiers'], message: TIER_ERRORS[err] });
  });
export type VariantForm = z.infer<typeof variantFormSchema>;

export const emptyVariant = (): VariantForm => ({
  sku: '', name: '', barcode: '', basePrice: null, moq: 1, unit: 'cái', weightGram: null, lowStockThreshold: 10, allowBackorder: false, isActive: true, sortOrder: 0, priceTiers: [],
});

/** Form value → API body (variantSchema on the server). */
export const variantPayload = (v: VariantForm) => ({ ...v, sku: v.sku.toUpperCase(), barcode: v.barcode || null, priceTiers: [...v.priceTiers].sort((a, b) => a.minQty - b.minQty) });

const nullableNumber = { setValueAs: (v: unknown) => (v === '' || v == null ? null : Number(v)) };

export function VariantDialog({
  open,
  onClose,
  initial,
  onSubmit,
  title,
  saving,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  initial: VariantForm;
  onSubmit: (v: VariantForm) => void | Promise<void>;
  title: string;
  saving?: boolean;
}>) {
  const { register, handleSubmit, control, reset, watch, formState } = useForm<VariantForm>({ resolver: zodResolver(variantFormSchema), defaultValues: initial });
  const tiers = useFieldArray({ control, name: 'priceTiers' });
  useEffect(() => {
    if (open) reset(initial);
    // Reset only when the dialog opens – `initial` is often a fresh object each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const e = formState.errors;
  const [basePrice, moq, liveTiers] = watch(['basePrice', 'moq', 'priceTiers']);
  const tierErr = e.priceTiers?.message ?? e.priceTiers?.root?.message;
  const validTiers = (liveTiers ?? []).filter((t) => Number.isFinite(t.minQty) && Number.isFinite(t.unitPrice));
  const preview = basePrice != null && Number.isFinite(basePrice) ? [moq, ...validTiers.map((t) => t.minQty)].filter((q) => Number.isFinite(q) && q > 0) : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={saving} onClick={handleSubmit(onSubmit)}>
            Lưu biến thể
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="SKU" required error={e.sku?.message}>
            <Input className="uppercase" {...register('sku')} aria-invalid={!!e.sku} />
          </Field>
          <Field label="Quy cách / dung tích" required error={e.name?.message} hint="VD: Chai 500ml, Thùng 24 chai" className="sm:col-span-2">
            <Input {...register('name')} aria-invalid={!!e.name} />
          </Field>
          <Field label="Giá sỉ cơ bản (VND)" error={e.basePrice?.message} hint="Để trống = Liên hệ báo giá">
            <Input type="number" min={0} inputMode="numeric" {...register('basePrice', nullableNumber)} />
          </Field>
          <Field label="MOQ (SL tối thiểu)" required error={e.moq?.message}>
            <Input type="number" min={1} {...register('moq', { valueAsNumber: true })} />
          </Field>
          <Field label="Đơn vị" required error={e.unit?.message}>
            <Input {...register('unit')} />
          </Field>
          <Field label="Mã vạch" error={e.barcode?.message}>
            <Input {...register('barcode')} />
          </Field>
          <Field label="Khối lượng (gram)" error={e.weightGram?.message}>
            <Input type="number" min={0} {...register('weightGram', nullableNumber)} />
          </Field>
          <Field label="Ngưỡng cảnh báo tồn" error={e.lowStockThreshold?.message}>
            <Input type="number" min={0} {...register('lowStockThreshold', { valueAsNumber: true })} />
          </Field>
          <Field label="Thứ tự" error={e.sortOrder?.message}>
            <Input type="number" {...register('sortOrder', { valueAsNumber: true })} />
          </Field>
          <div className="flex flex-col justify-end gap-2 sm:col-span-2">
            <Checkbox label="Đang bán" {...register('isActive')} />
            <Checkbox label="Cho phép đặt trước khi hết hàng" {...register('allowBackorder')} />
          </div>
        </div>

        <div className="rounded-lg border border-line">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <div>
              <p className="text-sm font-medium">Bậc giá theo số lượng</p>
              <p className="text-xs text-muted">Số lượng ≥ MOQ, giá giảm dần và thấp hơn giá cơ bản</p>
            </div>
            <Button size="sm" variant="secondary" disabled={basePrice == null} onClick={() => tiers.append({ minQty: Math.max(moq || 1, (validTiers.at(-1)?.minQty ?? 0) + 1), unitPrice: Number.NaN })}>
              <Plus className="h-3.5 w-3.5" /> Thêm bậc
            </Button>
          </div>
          <div className="space-y-2 p-3">
            {!tiers.fields.length && <p className="text-xs text-muted">{basePrice == null ? 'Biến thể liên hệ giá không có bậc giá.' : 'Chưa có bậc giá – áp dụng giá cơ bản cho mọi số lượng.'}</p>}
            {tiers.fields.map((f, i) => (
              <div key={f.id} className="flex items-start gap-2">
                <Field className="flex-1" error={e.priceTiers?.[i]?.minQty?.message}>
                  <Input type="number" min={1} aria-label="Từ số lượng" placeholder="Từ SL" {...register(`priceTiers.${i}.minQty`, { valueAsNumber: true })} />
                </Field>
                <Field className="flex-1" error={e.priceTiers?.[i]?.unitPrice?.message}>
                  <Input type="number" min={0} aria-label="Đơn giá" placeholder="Đơn giá (VND)" {...register(`priceTiers.${i}.unitPrice`, { valueAsNumber: true })} />
                </Field>
                <Button variant="ghost" size="icon" aria-label="Xoá bậc giá" onClick={() => tiers.remove(i)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {tierErr && <p className="text-xs font-medium text-red-600">{tierErr}</p>}
            {preview.length > 1 && (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted">
                Xem trước:
                {[...new Set(preview)]
                  .sort((a, b) => a - b)
                  .map((q) => (
                    <span key={q} className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-800">
                      ≥{q}: {formatVnd(resolveUnitPrice({ basePrice, moq, tiers: validTiers }, q))}
                    </span>
                  ))}
              </div>
            )}
          </div>
        </div>
      </form>
    </Dialog>
  );
}
