'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { PAYMENT_METHOD_LABEL, shippingAddressSchema, vnPhone } from '@b2b/shared';
import { Alert, Button, Dialog, Field, Input, LoadingBlock, Select, Textarea } from '@/components/ui';
import { VariantPicker } from '@/components/variant-picker';
import { api } from '@/lib/api';
import { formatDate, formatVnd, toDateInput } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { Order, Quote, QuoteSuggestionLine, Rfq } from '@/lib/types';

const quoteSchema = z.object({
  validUntil: z.string().min(1, 'Chọn ngày hết hạn'),
  shippingFee: z.number({ error: 'Nhập phí vận chuyển' }).int().nonnegative(),
  note: z.string().trim().max(2000),
  terms: z.string().trim().max(5000),
  items: z
    .array(
      z.object({
        variantId: z.string(),
        productName: z.string(),
        variantName: z.string(),
        sku: z.string(),
        qty: z.number({ error: 'Nhập SL' }).int().positive('SL ≥ 1'),
        unitPrice: z.number({ error: 'Nhập đơn giá' }).int().nonnegative('Giá ≥ 0'),
      }),
    )
    .min(1, 'Báo giá cần ít nhất một dòng'),
});
type QuoteValues = z.infer<typeof quoteSchema>;

export function CreateQuoteDialog({ rfq, onClose }: Readonly<{ rfq: Rfq; onClose: () => void }>) {
  const suggestion = useQuery({ queryKey: ['quote-suggestion', rfq.id], queryFn: () => api<QuoteSuggestionLine[]>(`/admin/rfqs/${rfq.id}/quote-suggestion`) });
  const [picker, setPicker] = useState(false);
  const { register, control, handleSubmit, reset, watch, formState } = useForm<QuoteValues>({
    resolver: zodResolver(quoteSchema),
    defaultValues: { validUntil: toDateInput(new Date(Date.now() + 7 * 86_400_000)), shippingFee: 0, note: '', terms: '', items: [] },
  });
  const items = useFieldArray({ control, name: 'items' });
  useEffect(() => {
    if (suggestion.data) {
      reset((prev) => ({
        ...prev,
        items: suggestion.data.map((s) => ({ variantId: s.variantId, productName: s.productName, variantName: s.variantName, sku: s.sku, qty: s.qty, unitPrice: s.listUnitPrice ?? Number.NaN })),
      }));
    }
  }, [suggestion.data, reset]);
  const create = useMut(
    (v: QuoteValues) =>
      api<Quote>(`/admin/rfqs/${rfq.id}/quotes`, {
        method: 'POST',
        body: {
          validUntil: new Date(`${v.validUntil}T23:59:59`).toISOString(),
          shippingFee: v.shippingFee,
          note: v.note || undefined,
          terms: v.terms || undefined,
          items: v.items.map((i) => ({ variantId: i.variantId, qty: i.qty, unitPrice: i.unitPrice })),
        },
      }),
    { success: 'Đã tạo báo giá nháp', invalidate: [['rfq', rfq.id], ['rfqs']], onSuccess: onClose },
  );
  const lines = watch('items');
  const fee = watch('shippingFee');
  const subtotal = lines.reduce((s, l) => s + (Number.isFinite(l.qty) && Number.isFinite(l.unitPrice) ? l.qty * l.unitPrice : 0), 0);
  const e = formState.errors;
  const submit = handleSubmit((v) => create.mutate(v));
  const minDate = toDateInput(new Date(Date.now() + 86_400_000));

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={`Lập báo giá cho ${rfq.code}`}
      description="Đơn giá được gợi ý theo bảng giá hiện hành (bậc giá theo số lượng). Có thể điều chỉnh theo thương lượng."
      footer={
        <>
          <span className="mr-auto self-center text-sm">
            Tạm tính <strong className="tabular-nums">{formatVnd(subtotal)}</strong> · Tổng <strong className="tabular-nums">{formatVnd(subtotal + (Number.isFinite(fee) ? fee : 0))}</strong>
          </span>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={create.isPending} onClick={submit}>
            Lưu báo giá nháp
          </Button>
        </>
      }
    >
      {suggestion.isLoading ? (
        <LoadingBlock />
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-surface text-left text-[11px] text-muted uppercase">
                <tr>
                  <th className="px-3 py-2">Sản phẩm</th>
                  <th className="w-24 px-3 py-2">SL</th>
                  <th className="w-40 px-3 py-2">Đơn giá (VND)</th>
                  <th className="w-36 px-3 py-2 text-right">Thành tiền</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {items.fields.map((f, i) => {
                  const l = lines[i];
                  const total = l && Number.isFinite(l.qty) && Number.isFinite(l.unitPrice) ? l.qty * l.unitPrice : 0;
                  const listPrice = suggestion.data?.find((s) => s.variantId === f.variantId)?.listUnitPrice;
                  return (
                    <tr key={f.id} className="border-t border-line align-top">
                      <td className="px-3 py-2">
                        <p className="font-medium">{f.productName}</p>
                        <p className="text-xs text-muted">
                          {f.sku} · {f.variantName}
                          {listPrice != null && ` · Giá niêm yết ${formatVnd(listPrice)}`}
                          {listPrice === null && ' · Liên hệ giá'}
                        </p>
                      </td>
                      <td className="px-3 py-2">
                        <Input type="number" min={1} aria-label="Số lượng" className="h-8" {...register(`items.${i}.qty`, { valueAsNumber: true })} aria-invalid={!!e.items?.[i]?.qty} />
                      </td>
                      <td className="px-3 py-2">
                        <Input type="number" min={0} aria-label="Đơn giá" className="h-8" {...register(`items.${i}.unitPrice`, { valueAsNumber: true })} aria-invalid={!!e.items?.[i]?.unitPrice} />
                        {e.items?.[i]?.unitPrice && <p className="mt-0.5 text-[11px] text-red-600">{e.items[i]?.unitPrice?.message}</p>}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatVnd(total)}</td>
                      <td className="py-2 pr-2">
                        <Button size="icon" variant="ghost" aria-label="Xoá dòng" onClick={() => items.remove(i)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="border-t border-line px-3 py-2">
              <Button size="sm" variant="ghost" onClick={() => setPicker(true)}>
                <Plus className="h-3.5 w-3.5" /> Thêm sản phẩm
              </Button>
              {e.items?.message && <span className="ml-2 text-xs text-red-600">{e.items.message}</span>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Hiệu lực đến" required error={e.validUntil?.message}>
              <Input type="date" min={minDate} {...register('validUntil')} />
            </Field>
            <Field label="Phí vận chuyển (VND)" error={e.shippingFee?.message}>
              <Input type="number" min={0} {...register('shippingFee', { valueAsNumber: true })} />
            </Field>
            <div />
            <Field label="Ghi chú gửi khách" className="sm:col-span-3">
              <Textarea rows={2} {...register('note')} />
            </Field>
            <Field label="Điều khoản (thanh toán, giao hàng...)" className="sm:col-span-3">
              <Textarea rows={3} {...register('terms')} placeholder="VD: Thanh toán 50% khi đặt, 50% khi nhận hàng. Giao trong 3–5 ngày làm việc." />
            </Field>
          </div>
        </form>
      )}
      <VariantPicker
        open={picker}
        onClose={() => setPicker(false)}
        exclude={lines.map((l) => l.variantId)}
        onPick={(v) => items.append({ variantId: v.id, productName: v.productName, variantName: v.name, sku: v.sku, qty: 1, unitPrice: Number.NaN })}
      />
    </Dialog>
  );
}

export function QuoteLinkDialog({ link, onClose }: Readonly<{ link: string; onClose: () => void }>) {
  return (
    <Dialog open onClose={onClose} size="md" title="Đã gửi báo giá" description="Khách nhận email kèm đường dẫn này (nếu có email). Bạn có thể gửi qua Zalo/điện thoại.">
      <div className="flex gap-2">
        <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Đường dẫn báo giá" />
        <Button
          variant="secondary"
          onClick={() => {
            navigator.clipboard
              .writeText(link)
              .then(() => toast.success('Đã sao chép đường dẫn'))
              .catch(() => toast.error('Không sao chép được, hãy chọn và sao chép thủ công'));
          }}
        >
          <Copy className="h-4 w-4" /> Sao chép
        </Button>
      </div>
    </Dialog>
  );
}

const convertSchema = z.object({
  quoteId: z.string().min(1, 'Chọn báo giá'),
  fullName: z.string().trim().min(2, 'Nhập họ tên').max(120),
  phone: vnPhone,
  email: z.union([z.literal(''), z.string().trim().email('Email không hợp lệ')]),
  address: shippingAddressSchema.shape.address,
  ward: z.string().trim().max(100),
  district: z.string().trim().max(100),
  province: shippingAddressSchema.shape.province,
  paymentMethod: z.enum(['BANK_TRANSFER', 'COD']),
  note: z.string().trim().max(1000),
});
type ConvertValues = z.infer<typeof convertSchema>;

export function ConvertDialog({ rfq, quotes, onClose, onDone }: Readonly<{ rfq: Rfq; quotes: Quote[]; onClose: () => void; onDone: (o: Order) => void }>) {
  const { register, handleSubmit, formState, watch } = useForm<ConvertValues>({
    resolver: zodResolver(convertSchema),
    defaultValues: {
      quoteId: quotes.find((q) => q.status === 'ACCEPTED')?.id ?? quotes[0]?.id ?? '',
      fullName: rfq.fullName,
      phone: rfq.phone,
      email: rfq.email ?? '',
      address: '',
      ward: '',
      district: '',
      province: '',
      paymentMethod: 'BANK_TRANSFER',
      note: '',
    },
  });
  const m = useMut(
    (v: ConvertValues) =>
      api<Order>(`/admin/rfqs/${rfq.id}/convert`, {
        method: 'POST',
        body: {
          quoteId: v.quoteId,
          contact: { fullName: v.fullName, phone: v.phone, email: v.email || null },
          shipping: { address: v.address, ward: v.ward || undefined, district: v.district || undefined, province: v.province },
          paymentMethod: v.paymentMethod,
          note: v.note || undefined,
        },
      }),
    { success: (o) => `Đã tạo đơn ${o.code}`, invalidate: [['rfq', rfq.id], ['rfqs'], ['orders'], ['dashboard']], onSuccess: onDone },
  );
  const e = formState.errors;
  const q = quotes.find((x) => x.id === watch('quoteId'));
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title="Chuyển báo giá thành đơn hàng"
      description="Đơn được tạo với đúng giá trong báo giá. Nếu báo giá đang ở trạng thái “Đã gửi”, hệ thống ghi nhận khách đã chấp nhận."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Tạo đơn hàng
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Báo giá" required className="sm:col-span-2" error={e.quoteId?.message}>
          <Select {...register('quoteId')}>
            {quotes.map((x) => (
              <option key={x.id} value={x.id}>
                {x.code} – {formatVnd(x.total)} – hiệu lực đến {formatDate(x.validUntil)}
              </option>
            ))}
          </Select>
        </Field>
        {q && new Date(q.validUntil) < new Date() && (
          <Alert tone="warning" className="sm:col-span-2">
            Báo giá này đã quá hạn hiệu lực.
          </Alert>
        )}
        <Field label="Người nhận" required error={e.fullName?.message}>
          <Input {...register('fullName')} />
        </Field>
        <Field label="Điện thoại" required error={e.phone?.message}>
          <Input {...register('phone')} />
        </Field>
        <Field label="Email" error={e.email?.message}>
          <Input type="email" {...register('email')} />
        </Field>
        <Field label="Thanh toán">
          <Select {...register('paymentMethod')}>
            {Object.entries(PAYMENT_METHOD_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Địa chỉ giao hàng" required className="sm:col-span-2" error={e.address?.message}>
          <Input {...register('address')} placeholder="Số nhà, đường" />
        </Field>
        <Field label="Phường/Xã">
          <Input {...register('ward')} />
        </Field>
        <Field label="Quận/Huyện">
          <Input {...register('district')} />
        </Field>
        <Field label="Tỉnh/Thành phố" required error={e.province?.message}>
          <Input {...register('province')} />
        </Field>
        <Field label="Ghi chú đơn hàng" className="sm:col-span-2">
          <Textarea rows={2} {...register('note')} />
        </Field>
      </form>
    </Dialog>
  );
}
