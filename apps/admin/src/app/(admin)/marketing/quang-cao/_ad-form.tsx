'use client';
import { Globe2, MoreHorizontal, ThumbsUp } from 'lucide-react';
import { Controller, type UseFormReturn, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { AD_CTA_LABEL, AD_OBJECTIVE_LABEL, AdCallToAction, AdObjective } from '@b2b/shared';
import { ImageField } from '@/components/media-picker';
import { ProductSelect } from '@/components/product-select';
import { Field, Input, Select, TagInput, Textarea } from '@/components/ui';
import { AD_MAX_DAYS, campaignDays, GENDER_LABEL } from '@/lib/ads';
import { formatVnd, toDateTimeInput, WEB_URL } from '@/lib/format';
import type { AdAccount, AdCampaign } from '@/lib/types';

const age = z.number({ error: 'Nhập tuổi' }).int().min(18, 'Tối thiểu 18').max(65, 'Tối đa 65');

export const adFormSchema = z
  .object({
    adAccountId: z.string().min(1, 'Chọn tài khoản quảng cáo'),
    productId: z.string(),
    name: z.string().trim().min(3, 'Tối thiểu 3 ký tự').max(200),
    objective: z.enum(AdObjective),
    primaryText: z.string().trim().min(10, 'Tối thiểu 10 ký tự').max(2000, 'Tối đa 2000 ký tự'),
    headline: z.string().trim().min(3, 'Tối thiểu 3 ký tự').max(80, 'Tối đa 80 ký tự'),
    description: z.string().trim().max(120, 'Tối đa 120 ký tự'),
    callToAction: z.enum(AdCallToAction),
    imageUrl: z.string().nullable(),
    link: z.string().trim().url('Liên kết không hợp lệ'),
    dailyBudget: z.number({ error: 'Nhập ngân sách' }).int('Số nguyên').positive('Phải lớn hơn 0'),
    startAt: z.string().min(1, 'Chọn thời gian bắt đầu'),
    endAt: z.string().min(1, 'Chọn thời gian kết thúc'),
    ageMin: age,
    ageMax: age,
    genders: z.enum(['ALL', 'MALE', 'FEMALE']),
    interests: z.array(z.string().trim().min(1).max(80)).max(15, 'Tối đa 15 gợi ý'),
  })
  .refine((v) => !v.startAt || !v.endAt || new Date(v.endAt) > new Date(v.startAt), { message: 'Kết thúc phải sau thời gian bắt đầu', path: ['endAt'] })
  .refine((v) => !v.startAt || !v.endAt || campaignDays(v.startAt, v.endAt) <= AD_MAX_DAYS, { message: `Chiến dịch tối đa ${AD_MAX_DAYS} ngày`, path: ['endAt'] })
  .refine((v) => v.ageMax >= v.ageMin, { message: 'Tuổi tối đa phải ≥ tuổi tối thiểu', path: ['ageMax'] });
export type AdFormValues = z.infer<typeof adFormSchema>;

export function emptyAdForm(): AdFormValues {
  const start = new Date(Math.ceil(Date.now() / 3_600_000) * 3_600_000 + 86_400_000);
  return {
    adAccountId: '',
    productId: '',
    name: '',
    objective: 'TRAFFIC',
    primaryText: '',
    headline: '',
    description: '',
    callToAction: 'SHOP_NOW',
    imageUrl: null,
    link: '',
    dailyBudget: 100_000,
    startAt: toDateTimeInput(start),
    endAt: toDateTimeInput(new Date(start.getTime() + 7 * 86_400_000)),
    ageMin: 22,
    ageMax: 55,
    genders: 'ALL',
    interests: [],
  };
}

export function campaignToForm(c: AdCampaign): AdFormValues {
  return {
    adAccountId: c.adAccountId,
    productId: c.productId ?? '',
    name: c.name,
    objective: c.objective,
    primaryText: c.primaryText,
    headline: c.headline,
    description: c.description ?? '',
    callToAction: c.callToAction,
    imageUrl: c.imageUrl,
    link: c.link,
    dailyBudget: c.dailyBudget,
    startAt: toDateTimeInput(c.startAt),
    endAt: toDateTimeInput(c.endAt),
    ageMin: c.targeting?.ageMin ?? 22,
    ageMax: c.targeting?.ageMax ?? 55,
    genders: c.targeting?.genders ?? 'ALL',
    interests: c.targeting?.interests ?? [],
  };
}

/** Body for PATCH /admin/ads/campaigns/:id (account and product cannot change after creation). */
export function formToUpdateBody(v: AdFormValues) {
  return {
    name: v.name,
    objective: v.objective,
    primaryText: v.primaryText,
    headline: v.headline,
    description: v.description || null,
    callToAction: v.callToAction,
    imageUrl: v.imageUrl || null,
    link: v.link,
    dailyBudget: v.dailyBudget,
    startAt: new Date(v.startAt).toISOString(),
    endAt: new Date(v.endAt).toISOString(),
    targeting: { ageMin: v.ageMin, ageMax: v.ageMax, genders: v.genders, interests: v.interests },
  };
}

export function formToCreateBody(v: AdFormValues) {
  return { ...formToUpdateBody(v), adAccountId: v.adAccountId, productId: v.productId || null };
}

/** Returns an error message when the budget is above the account cap (client-side guard; the API re-checks). */
export function capError(budget: number, cap: number | undefined) {
  return cap != null && Number.isFinite(budget) && budget > cap ? `Vượt trần tài khoản (${formatVnd(cap)}/ngày)` : undefined;
}

export function AdFormFields({ form, accounts, cap }: Readonly<{ form: UseFormReturn<AdFormValues>; accounts?: AdAccount[]; cap?: number }>) {
  const { register, control, formState } = form;
  const e = formState.errors;
  const [budget, startAt, endAt] = useWatch({ control, name: ['dailyBudget', 'startAt', 'endAt'] });
  const days = campaignDays(startAt, endAt);
  return (
    <div className="space-y-5">
      {accounts && (
        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="Tài khoản quảng cáo" required error={e.adAccountId?.message} hint={!accounts.length ? 'Chưa có tài khoản hoạt động – kết nối ở trang Tài khoản QC' : undefined}>
            <Select {...register('adAccountId')}>
              <option value="">— Chọn tài khoản —</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · trần {formatVnd(a.dailyBudgetCap)}/ngày
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sản phẩm quảng cáo" hint="Không bắt buộc">
            <Controller control={control} name="productId" render={({ field }) => <ProductSelect value={field.value} onChange={field.onChange} publishedOnly />} />
          </Field>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <Field label="Tên chiến dịch" required className="sm:col-span-2" error={e.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Mục tiêu" required>
          <Select {...register('objective')}>
            {Object.values(AdObjective).map((o) => (
              <option key={o} value={o}>
                {AD_OBJECTIVE_LABEL[o]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nút kêu gọi (CTA)" required>
          <Select {...register('callToAction')}>
            {Object.values(AdCallToAction).map((c) => (
              <option key={c} value={c}>
                {AD_CTA_LABEL[c]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nội dung chính (primary text)" required className="sm:col-span-2" error={e.primaryText?.message}>
          <Textarea rows={5} {...register('primaryText')} />
        </Field>
        <Field label="Tiêu đề (headline)" required error={e.headline?.message} hint="Tối đa 80 ký tự">
          <Input maxLength={80} {...register('headline')} />
        </Field>
        <Field label="Mô tả" error={e.description?.message} hint="Tối đa 120 ký tự">
          <Input maxLength={120} {...register('description')} />
        </Field>
        <Field label="Liên kết đích" required className="sm:col-span-2" error={e.link?.message}>
          <Input {...register('link')} placeholder={`${WEB_URL}/san-pham/...`} />
        </Field>
        <Field label="Ảnh quảng cáo" className="sm:col-span-2">
          <Controller control={control} name="imageUrl" render={({ field }) => <ImageField value={field.value} onChange={field.onChange} />} />
        </Field>
      </section>

      <section>
        <p className="mb-2 text-sm font-semibold">Ngân sách & lịch chạy</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Ngân sách/ngày (VND)" required error={e.dailyBudget?.message ?? capError(budget, cap)} hint={cap != null ? `Trần tài khoản: ${formatVnd(cap)}/ngày` : undefined}>
            <Input type="number" min={1} step={1000} max={cap} {...register('dailyBudget', { valueAsNumber: true })} />
          </Field>
          <Field label="Bắt đầu" required error={e.startAt?.message}>
            <Input type="datetime-local" {...register('startAt')} />
          </Field>
          <Field label="Kết thúc" required error={e.endAt?.message}>
            <Input type="datetime-local" {...register('endAt')} />
          </Field>
        </div>
        <p className="mt-2 text-xs text-muted">
          {days > 0 && Number.isFinite(budget) ? (
            <>
              Tổng ngân sách tối đa ≈ <b className="text-ink">{formatVnd(budget * days)}</b> ({formatVnd(budget)} × {days} ngày) – chỉ để tham khảo.
            </>
          ) : (
            'Nhập ngân sách và lịch chạy để xem tổng ngân sách.'
          )}
        </p>
      </section>

      <section>
        <p className="mb-2 text-sm font-semibold">Đối tượng</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tuổi từ" error={e.ageMin?.message}>
            <Input type="number" min={18} max={65} {...register('ageMin', { valueAsNumber: true })} />
          </Field>
          <Field label="Đến" error={e.ageMax?.message}>
            <Input type="number" min={18} max={65} {...register('ageMax', { valueAsNumber: true })} />
          </Field>
          <Field label="Giới tính">
            <Select {...register('genders')}>
              {Object.entries(GENDER_LABEL).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sở thích gợi ý" className="sm:col-span-3" error={e.interests?.message} hint="Chỉ là gợi ý cho người duyệt – Meta tự tìm đối tượng phù hợp (Advantage+).">
            <Controller control={control} name="interests" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="VD: chăm sóc da, spa, mỹ phẩm Hàn Quốc" />} />
          </Field>
        </div>
      </section>
    </div>
  );
}

function host(link: string) {
  try {
    return new URL(link).hostname.toUpperCase();
  } catch {
    return '';
  }
}

/** Mock Facebook feed ad – for reviewers only, Meta's real rendering may differ slightly. */
export function AdPreview({
  pageName,
  primaryText,
  imageUrl,
  headline,
  description,
  callToAction,
  link,
}: Readonly<{
  pageName: string;
  primaryText: string;
  imageUrl: string | null;
  headline: string;
  description: string | null;
  callToAction: AdCallToAction;
  link: string;
}>) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white text-[13px] shadow-sm">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{pageName.slice(0, 1).toUpperCase() || '?'}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{pageName || 'Fanpage'}</p>
          <p className="flex items-center gap-1 text-[11px] text-muted">
            Được tài trợ · <Globe2 className="h-3 w-3" />
          </p>
        </div>
        <MoreHorizontal className="h-4 w-4 text-muted" />
      </div>
      <p className="px-3 pb-2 whitespace-pre-line">{primaryText || <span className="text-muted">Nội dung chính…</span>}</p>
      <div className="aspect-square w-full bg-surface">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-xs text-muted">Chưa có ảnh</div>
        )}
      </div>
      <div className="flex items-center gap-3 bg-gray-50 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] text-muted">{host(link)}</p>
          <p className="truncate font-semibold">{headline || <span className="text-muted">Tiêu đề…</span>}</p>
          {description && <p className="truncate text-xs text-muted">{description}</p>}
        </div>
        <span className="shrink-0 rounded-md bg-gray-200 px-3 py-1.5 text-xs font-semibold">{AD_CTA_LABEL[callToAction]}</span>
      </div>
      <div className="flex items-center justify-around border-t border-line py-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1">
          <ThumbsUp className="h-3.5 w-3.5" /> Thích
        </span>
        <span>Bình luận</span>
        <span>Chia sẻ</span>
      </div>
    </div>
  );
}
