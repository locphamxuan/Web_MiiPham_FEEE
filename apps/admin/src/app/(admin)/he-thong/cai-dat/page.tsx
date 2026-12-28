'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Controller, useForm, type FieldValues } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Button, Card, CardBody, CardHeader, Field, Input, LoadingBlock, PageHeader, TagInput } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useMut } from '@/lib/hooks';
import { TelegramCard } from './_telegram-card';

// Mirrors SETTING_SCHEMAS in apps/api/src/modules/settings/settings.service.ts
const companySchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên doanh nghiệp').max(200),
  phone: z.string().trim().max(30),
  email: z.string().trim().max(200),
  address: z.string().trim().max(300),
  taxCode: z.string().trim().max(20),
});
const bankSchema = z.object({
  bankBin: z.string().trim().regex(/^\d{6}$/, 'Mã BIN ngân hàng gồm 6 chữ số'),
  bankName: z.string().trim().max(100),
  accountNo: z.string().trim().regex(/^[0-9A-Za-z]{4,30}$/, 'Số tài khoản 4–30 ký tự chữ/số'),
  accountName: z.string().trim().max(100),
});
const notifySchema = z.object({ emails: z.array(z.string().trim().email('Email không hợp lệ')).max(10, 'Tối đa 10 email') });
const socialSchema = z.object({ facebook: z.string().trim().max(300), instagram: z.string().trim().max(300), zalo: z.string().trim().max(300) });

type Settings = { company?: z.infer<typeof companySchema>; bank?: z.infer<typeof bankSchema>; orderNotifyEmails?: string[]; telegramChatIds?: string[]; social?: z.infer<typeof socialSchema> };

function SettingCard<T extends FieldValues>({
  title,
  description,
  schema,
  defaults,
  toBody,
  settingKey,
  canEdit,
  children,
}: Readonly<{
  title: string;
  description?: string;
  schema: z.ZodType<T, T>;
  defaults: T;
  toBody: (v: T) => unknown;
  settingKey: string;
  canEdit: boolean;
  children: (f: ReturnType<typeof useForm<T>>) => React.ReactNode;
}>) {
  const form = useForm<T>({ resolver: zodResolver(schema), defaultValues: defaults as never });
  const m = useMut((v: T) => api(`/admin/settings/${settingKey}`, { method: 'PUT', body: toBody(v) }), {
    success: `Đã lưu ${title.toLowerCase()}`,
    invalidate: [['settings']],
    onSuccess: (_, v) => form.reset(v),
  });
  return (
    <Card>
      <CardHeader
        title={title}
        description={description}
        actions={
          canEdit && (
            <Button size="sm" loading={m.isPending} disabled={!form.formState.isDirty} onClick={form.handleSubmit((v) => m.mutate(v))}>
              Lưu
            </Button>
          )
        }
      />
      <CardBody>
        <fieldset disabled={!canEdit}>{children(form)}</fieldset>
      </CardBody>
    </Card>
  );
}

export default function SettingsPage() {
  const { can } = useAuth();
  const canEdit = can(Permission.SettingsWrite);
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: () => api<Settings>('/admin/settings') });
  if (isLoading || !data) return <LoadingBlock />;
  const c = data.company;
  const b = data.bank;
  const s = data.social;
  const sampleBank = !b?.accountNo || /^0+$/.test(b.accountNo);

  return (
    <RequirePerm perm={Permission.DashboardView}>
      <PageHeader title="Cài đặt" description="Thông tin hiển thị trên website, email và hướng dẫn thanh toán" />
      {!canEdit && (
        <Alert tone="info" className="mb-4">
          Bạn chỉ có quyền xem. Liên hệ chủ doanh nghiệp để thay đổi cài đặt.
        </Alert>
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <SettingCard
          title="Thông tin doanh nghiệp"
          description="Hiển thị ở chân trang website, email và phiếu in đơn hàng"
          settingKey="company"
          schema={companySchema}
          canEdit={canEdit}
          defaults={{ name: c?.name ?? '', phone: c?.phone ?? '', email: c?.email ?? '', address: c?.address ?? '', taxCode: c?.taxCode ?? '' }}
          toBody={(v) => v}
        >
          {({ register, formState: { errors: e } }) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tên doanh nghiệp" required className="sm:col-span-2" error={e.name?.message}>
                <Input {...register('name')} />
              </Field>
              <Field label="Điện thoại / hotline" hint="Nhiều số: cách nhau bằng dấu gạch nối, VD: 0903 066 233 - 0989 024 736" error={e.phone?.message}>
                <Input {...register('phone')} />
              </Field>
              <Field label="Email liên hệ" error={e.email?.message}>
                <Input type="email" {...register('email')} />
              </Field>
              <Field label="Địa chỉ" className="sm:col-span-2" error={e.address?.message}>
                <Input {...register('address')} />
              </Field>
              <Field label="Mã số thuế" error={e.taxCode?.message}>
                <Input {...register('taxCode')} />
              </Field>
            </div>
          )}
        </SettingCard>
        <SettingCard
          title="Tài khoản ngân hàng"
          description={sampleBank ? 'Đang là tài khoản mẫu nên khách chưa thấy mã QR. Hãy nhập tài khoản thật.' : 'Dùng tạo mã VietQR cho đơn chuyển khoản'}
          settingKey="bank"
          schema={bankSchema}
          canEdit={canEdit}
          defaults={{ bankBin: b?.bankBin ?? '', bankName: b?.bankName ?? '', accountNo: b?.accountNo ?? '', accountName: b?.accountName ?? '' }}
          toBody={(v) => ({ ...v, accountName: v.accountName.toUpperCase() })}
        >
          {({ register, formState: { errors: e } }) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mã BIN ngân hàng" required error={e.bankBin?.message} hint="VD: Vietcombank 970436, Techcombank 970407">
                <Input inputMode="numeric" {...register('bankBin')} />
              </Field>
              <Field label="Tên ngân hàng" error={e.bankName?.message}>
                <Input {...register('bankName')} />
              </Field>
              <Field label="Số tài khoản" required error={e.accountNo?.message}>
                <Input {...register('accountNo')} />
              </Field>
              <Field label="Chủ tài khoản" error={e.accountName?.message} hint="Viết hoa không dấu như trên ngân hàng">
                <Input className="uppercase" {...register('accountName')} />
              </Field>
            </div>
          )}
        </SettingCard>
        <SettingCard
          title="Email nhận thông báo"
          description="Nhận email khi có đơn hàng, yêu cầu mua sỉ mới hoặc khách báo đã chuyển khoản"
          settingKey="orderNotifyEmails"
          schema={notifySchema}
          canEdit={canEdit}
          defaults={{ emails: data.orderNotifyEmails ?? [] }}
          toBody={(v) => v.emails}
        >
          {({ control, formState: { errors: e } }) => (
            <Field label="Danh sách email" error={e.emails?.message ?? (Array.isArray(e.emails) ? e.emails.find(Boolean)?.message : undefined)}>
              <Controller control={control} name="emails" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="email@congty.vn rồi Enter" />} />
            </Field>
          )}
        </SettingCard>
        <TelegramCard chatIds={data.telegramChatIds ?? []} canEdit={canEdit} />
        <SettingCard
          title="Mạng xã hội"
          description="Liên kết hiển thị trên website"
          settingKey="social"
          schema={socialSchema}
          canEdit={canEdit}
          defaults={{ facebook: s?.facebook ?? '', instagram: s?.instagram ?? '', zalo: s?.zalo ?? '' }}
          toBody={(v) => v}
        >
          {({ register }) => (
            <div className="grid gap-4">
              <Field label="Facebook">
                <Input {...register('facebook')} placeholder="https://facebook.com/..." />
              </Field>
              <Field label="Instagram">
                <Input {...register('instagram')} placeholder="https://instagram.com/..." />
              </Field>
              <Field label="Zalo" hint="Số điện thoại hoặc link; dùng cho mọi nút Zalo trên website">
                <Input {...register('zalo')} placeholder="0903066233 hoặc https://zalo.me/..." />
              </Field>
            </div>
          )}
        </SettingCard>
      </div>
    </RequirePerm>
  );
}
