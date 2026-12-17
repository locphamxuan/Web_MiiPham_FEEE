'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Checkbox, Dialog, Field, Input, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { nullify } from '@/lib/catalog';
import { useMut } from '@/lib/hooks';
import type { Supplier } from '@/lib/types';

const schema = z.object({
  code: z.string().trim().min(2, 'Mã tối thiểu 2 ký tự').max(30).regex(/^[A-Za-z0-9_-]+$/, 'Chỉ gồm chữ, số, gạch'),
  name: z.string().trim().min(2, 'Nhập tên nhà cung cấp').max(200),
  contactName: z.string().trim().max(120),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(''), z.string().trim().email('Email không hợp lệ').max(200)]),
  address: z.string().trim().max(300),
  taxCode: z.string().trim().max(20),
  note: z.string().trim().max(2000),
  isActive: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

export function SupplierDialog({ editing, onClose, onSaved }: Readonly<{ editing?: Supplier; onClose: () => void; onSaved?: (s: Supplier) => void }>) {
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: editing?.code ?? '',
      name: editing?.name ?? '',
      contactName: editing?.contactName ?? '',
      phone: editing?.phone ?? '',
      email: editing?.email ?? '',
      address: editing?.address ?? '',
      taxCode: editing?.taxCode ?? '',
      note: editing?.note ?? '',
      isActive: editing?.isActive ?? true,
    },
  });
  const save = useMut(
    (v: FormValues) => {
      const body = {
        code: v.code.toUpperCase(),
        name: v.name,
        contactName: nullify(v.contactName),
        phone: nullify(v.phone),
        email: v.email || null,
        address: nullify(v.address),
        taxCode: nullify(v.taxCode),
        note: nullify(v.note),
        isActive: v.isActive,
      };
      return editing ? api<Supplier>(`/admin/suppliers/${editing.id}`, { method: 'PATCH', body }) : api<Supplier>('/admin/suppliers', { method: 'POST', body });
    },
    {
      success: 'Đã lưu nhà cung cấp',
      invalidate: [['suppliers'], ['supplier']],
      onSuccess: (s) => {
        onSaved?.(s);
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
      title={editing ? `Sửa nhà cung cấp ${editing.code}` : 'Thêm nhà cung cấp'}
      description="Thông tin nội bộ – không hiển thị trên cửa hàng"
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
        <Field label="Mã NCC" required error={e.code?.message}>
          <Input className="uppercase" {...register('code')} />
        </Field>
        <Field label="Tên nhà cung cấp" required error={e.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Người liên hệ" error={e.contactName?.message}>
          <Input {...register('contactName')} />
        </Field>
        <Field label="Điện thoại" error={e.phone?.message}>
          <Input {...register('phone')} />
        </Field>
        <Field label="Email" error={e.email?.message}>
          <Input type="email" {...register('email')} />
        </Field>
        <Field label="Mã số thuế" error={e.taxCode?.message}>
          <Input {...register('taxCode')} />
        </Field>
        <Field label="Địa chỉ" className="sm:col-span-2" error={e.address?.message}>
          <Input {...register('address')} />
        </Field>
        <Field label="Ghi chú" className="sm:col-span-2" error={e.note?.message}>
          <Textarea {...register('note')} />
        </Field>
        <Checkbox label="Đang hợp tác" {...register('isActive')} />
      </form>
    </Dialog>
  );
}
