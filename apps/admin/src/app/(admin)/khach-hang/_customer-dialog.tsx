'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { vnPhone } from '@b2b/shared';
import { Button, Checkbox, Dialog, Field, Input, Select, TagInput, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { nullify } from '@/lib/catalog';
import { useMut } from '@/lib/hooks';
import type { Customer } from '@/lib/types';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Nhập họ tên').max(120),
  phone: vnPhone,
  email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Email không hợp lệ')]),
  companyName: z.string().trim().max(200),
  taxCode: z.string().trim().max(20),
  address: z.string().trim().max(300),
  ward: z.string().trim().max(100),
  district: z.string().trim().max(100),
  province: z.string().trim().max(100),
  type: z.enum(['LEAD', 'CUSTOMER']),
  source: z.string().trim().max(50),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
  internalNote: z.string().trim().max(5000),
  isActive: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

export function CustomerDialog({ editing, onClose, onSaved }: Readonly<{ editing?: Customer; onClose: () => void; onSaved?: (c: Customer) => void }>) {
  const { register, handleSubmit, control, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: editing?.fullName ?? '',
      phone: editing?.phone ?? '',
      email: editing?.email ?? '',
      companyName: editing?.companyName ?? '',
      taxCode: editing?.taxCode ?? '',
      address: editing?.address ?? '',
      ward: editing?.ward ?? '',
      district: editing?.district ?? '',
      province: editing?.province ?? '',
      type: editing?.type ?? 'LEAD',
      source: editing?.source ?? '',
      tags: editing?.tags ?? [],
      internalNote: editing?.internalNote ?? '',
      isActive: editing?.isActive ?? true,
    },
  });
  const save = useMut(
    (v: FormValues) => {
      const body = {
        ...v,
        email: v.email || null,
        companyName: nullify(v.companyName),
        taxCode: nullify(v.taxCode),
        address: nullify(v.address),
        ward: nullify(v.ward),
        district: nullify(v.district),
        province: nullify(v.province),
        source: nullify(v.source) ?? undefined,
        internalNote: nullify(v.internalNote),
      };
      return editing ? api<Customer>(`/admin/customers/${editing.id}`, { method: 'PATCH', body }) : api<Customer>('/admin/customers', { method: 'POST', body });
    },
    {
      success: 'Đã lưu khách hàng',
      invalidate: [['customers'], ['customer']],
      onSuccess: (c) => {
        onSaved?.(c);
        onClose();
      },
    },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={editing ? `Sửa khách hàng ${editing.fullName}` : 'Thêm khách hàng'}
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
        <Field label="Họ tên" required error={e.fullName?.message}>
          <Input {...register('fullName')} />
        </Field>
        <Field label="Điện thoại" required error={e.phone?.message}>
          <Input {...register('phone')} />
        </Field>
        <Field label="Email" error={e.email?.message}>
          <Input type="email" {...register('email')} />
        </Field>
        <Field label="Phân loại">
          <Select {...register('type')}>
            <option value="LEAD">Lead (tiềm năng)</option>
            <option value="CUSTOMER">Khách hàng (đã mua)</option>
          </Select>
        </Field>
        <Field label="Tên doanh nghiệp / cửa hàng" error={e.companyName?.message}>
          <Input {...register('companyName')} />
        </Field>
        <Field label="Mã số thuế" error={e.taxCode?.message}>
          <Input {...register('taxCode')} />
        </Field>
        <Field label="Địa chỉ" className="sm:col-span-2">
          <Input {...register('address')} />
        </Field>
        <Field label="Phường/Xã">
          <Input {...register('ward')} />
        </Field>
        <Field label="Quận/Huyện">
          <Input {...register('district')} />
        </Field>
        <Field label="Tỉnh/Thành phố">
          <Input {...register('province')} />
        </Field>
        <Field label="Nguồn" hint="VD: website, zalo, hội chợ">
          <Input {...register('source')} />
        </Field>
        <Field label="Nhãn" className="sm:col-span-2">
          <Controller control={control} name="tags" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="VD: spa, đại lý cấp 1" />} />
        </Field>
        <Field label="Ghi chú nội bộ" className="sm:col-span-2" hint="Chỉ nhân viên thấy">
          <Textarea rows={3} {...register('internalNote')} />
        </Field>
        {editing && <Checkbox label="Tài khoản đang hoạt động (bỏ chọn để khoá đăng nhập)" {...register('isActive')} />}
      </form>
    </Dialog>
  );
}
