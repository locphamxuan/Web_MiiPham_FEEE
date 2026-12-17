'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { PenLine } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { AD_OBJECTIVE_LABEL, AdObjective } from '@b2b/shared';
import { ProductSelect } from '@/components/product-select';
import { Alert, Button, Dialog, Field, Input, Select, Textarea } from '@/components/ui';
import { AD_MAX_DAYS, ADS_INVALIDATE, useAdAccounts } from '@/lib/ads';
import { api } from '@/lib/api';
import { formatVnd } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { AdCampaign } from '@/lib/types';
import { AdFormFields, type AdFormValues, adFormSchema, capError, emptyAdForm, formToCreateBody } from './_ad-form';

const genSchema = z.object({
  adAccountId: z.string().min(1, 'Chọn tài khoản quảng cáo'),
  productId: z.string().min(1, 'Chọn sản phẩm'),
  objective: z.enum(AdObjective),
  dailyBudget: z.number({ error: 'Nhập ngân sách' }).int('Số nguyên').positive('Phải lớn hơn 0'),
  durationDays: z.number({ error: 'Nhập số ngày' }).int().min(1, 'Tối thiểu 1 ngày').max(AD_MAX_DAYS, `Tối đa ${AD_MAX_DAYS} ngày`),
  instructions: z.string().trim().max(1000),
});
type GenValues = z.infer<typeof genSchema>;

export function GenerateAdDialog({ onClose, onDone }: Readonly<{ onClose: () => void; onDone: (c: AdCampaign) => void }>) {
  const accounts = useAdAccounts();
  const active = accounts.data?.filter((a) => a.isActive) ?? [];
  const { register, handleSubmit, control, formState, setError } = useForm<GenValues>({
    resolver: zodResolver(genSchema),
    defaultValues: { adAccountId: '', productId: '', objective: 'TRAFFIC', dailyBudget: 100_000, durationDays: 7, instructions: '' },
  });
  const [accountId, budget, days] = useWatch({ control, name: ['adAccountId', 'dailyBudget', 'durationDays'] });
  const account = active.find((a) => a.id === accountId);
  const overCap = capError(budget, account?.dailyBudgetCap);
  const m = useMut((v: GenValues) => api<AdCampaign>('/admin/ads/campaigns/generate', { method: 'POST', body: { ...v, instructions: v.instructions || undefined } }), {
    success: 'AI đã tạo đề xuất chiến dịch – hãy kiểm tra trước khi gửi duyệt',
    invalidate: [...ADS_INVALIDATE, ['ai-generations']],
    onSuccess: onDone,
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const over = capError(v.dailyBudget, account?.dailyBudgetCap);
    if (over) return setError('dailyBudget', { message: over });
    m.mutate(v);
  });
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <PenLine className="h-4 w-4 text-brand-600" aria-hidden /> Tạo đề xuất quảng cáo bằng AI
        </span>
      }
      description="AI viết nội dung, gợi ý đối tượng và ngân sách (không vượt mức bạn nhập). Không có gì được gửi lên Meta cho đến khi người có quyền duyệt và bấm “Chạy quảng cáo”."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} disabled={!!overCap} onClick={submit}>
            {m.isPending ? 'AI đang soạn…' : 'Tạo đề xuất'}
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Tài khoản quảng cáo" required className="sm:col-span-2" error={e.adAccountId?.message} hint={accounts.isSuccess && !active.length ? 'Chưa có tài khoản hoạt động – kết nối ở trang Tài khoản QC' : undefined}>
          <Select {...register('adAccountId')}>
            <option value="">— Chọn tài khoản —</option>
            {active.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} (act_{a.externalId}) · trần {formatVnd(a.dailyBudgetCap)}/ngày
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Sản phẩm (đang công khai)" required className="sm:col-span-2" error={e.productId?.message}>
          <Controller control={control} name="productId" render={({ field }) => <ProductSelect value={field.value} onChange={field.onChange} publishedOnly />} />
        </Field>
        <Field label="Mục tiêu" required className="sm:col-span-2">
          <Select {...register('objective')}>
            {Object.values(AdObjective).map((o) => (
              <option key={o} value={o}>
                {AD_OBJECTIVE_LABEL[o]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Ngân sách tối đa/ngày (VND)"
          required
          error={e.dailyBudget?.message ?? overCap}
          hint={account ? `Trần tài khoản: ${formatVnd(account.dailyBudgetCap)}/ngày` : 'AI có thể đề xuất thấp hơn, không bao giờ cao hơn'}
        >
          <Input type="number" min={1} step={1000} max={account?.dailyBudgetCap} {...register('dailyBudget', { valueAsNumber: true })} />
        </Field>
        <Field label="Số ngày chạy" required error={e.durationDays?.message} hint="Bắt đầu từ ngày mai, sửa được sau">
          <Input type="number" min={1} max={AD_MAX_DAYS} {...register('durationDays', { valueAsNumber: true })} />
        </Field>
        {Number.isFinite(budget) && Number.isFinite(days) && budget > 0 && days > 0 && (
          <p className="text-xs text-muted sm:col-span-2">
            Tổng tối đa ≈ <b className="text-ink">{formatVnd(budget * days)}</b> ({formatVnd(budget)} × {days} ngày)
          </p>
        )}
        <Field label="Yêu cầu thêm cho AI" className="sm:col-span-2">
          <Textarea rows={3} {...register('instructions')} placeholder="VD: nhấn mạnh giá sỉ cho chủ spa, tránh nhắc khuyến mãi" />
        </Field>
      </form>
    </Dialog>
  );
}

export function CreateAdDialog({ onClose, onDone }: Readonly<{ onClose: () => void; onDone: (c: AdCampaign) => void }>) {
  const accounts = useAdAccounts();
  const active = accounts.data?.filter((a) => a.isActive) ?? [];
  const form = useForm<AdFormValues>({ resolver: zodResolver(adFormSchema), defaultValues: emptyAdForm() });
  const accountId = useWatch({ control: form.control, name: 'adAccountId' });
  const cap = active.find((a) => a.id === accountId)?.dailyBudgetCap;
  const m = useMut((v: AdFormValues) => api<AdCampaign>('/admin/ads/campaigns', { method: 'POST', body: formToCreateBody(v) }), {
    success: 'Đã tạo chiến dịch nháp',
    invalidate: ADS_INVALIDATE,
    onSuccess: onDone,
  });
  const submit = form.handleSubmit((v) => {
    const over = capError(v.dailyBudget, cap);
    if (over) return form.setError('dailyBudget', { message: over });
    m.mutate(v);
  });
  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title="Tạo chiến dịch quảng cáo thủ công"
      description="Chiến dịch được lưu ở trạng thái Nháp. Cần gửi duyệt và được duyệt trước khi chạy."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Lưu nháp
          </Button>
        </>
      }
    >
      {accounts.isSuccess && !active.length && (
        <Alert tone="warning" className="mb-4">
          Chưa có tài khoản quảng cáo đang hoạt động.
        </Alert>
      )}
      <form onSubmit={submit} noValidate>
        <AdFormFields form={form} accounts={active} cap={cap} />
      </form>
    </Dialog>
  );
}
