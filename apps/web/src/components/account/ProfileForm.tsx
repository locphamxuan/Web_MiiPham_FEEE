'use client';

import { useState } from 'react';
import { BadgeCheck, MailWarning } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { z } from 'zod';
import { vnPhone } from '@b2b/shared';
import { api } from '@/lib/api';
import { apiFieldErrors, errorMessage, zodFieldErrors, type FieldErrors } from '@/lib/form';
import type { Customer } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';

// Mirrors profileSchema in apps/api/src/modules/auth/customer-auth.controller.ts (empty → null clears a field).
const nullable = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên').max(120),
  phone: vnPhone,
  companyName: nullable(200),
  taxCode: nullable(20),
  address: nullable(300),
  ward: nullable(100),
  district: nullable(100),
  province: nullable(100),
});
type FormState = Record<keyof z.input<typeof profileSchema>, string>;

const toForm = (u: Customer): FormState => ({
  fullName: u.fullName ?? '',
  phone: u.phone ?? '',
  companyName: u.companyName ?? '',
  taxCode: u.taxCode ?? '',
  address: u.address ?? '',
  ward: u.ward ?? '',
  district: u.district ?? '',
  province: u.province ?? '',
});

export function ProfileForm() {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const tch = useTranslations('checkout');
  const { user, setUser } = useAuth();
  const [form, setForm] = useState<FormState>(() => toForm(user!));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) return setErrors(zodFieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    try {
      const updated = await api<Customer>('/store/auth/me', { method: 'PATCH', body: parsed.data });
      setUser(updated);
      setForm(toForm(updated));
      toast.success(t('saved'));
    } catch (err) {
      setErrors(apiFieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <Card>
        <CardTitle>{t('profile')}</CardTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input label={tch('email')} value={user.email} disabled readOnly />
            <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${user.emailVerifiedAt ? 'text-emerald-700' : 'text-amber-700'}`}>
              {user.emailVerifiedAt ? <BadgeCheck className="size-3.5" aria-hidden /> : <MailWarning className="size-3.5" aria-hidden />}
              {user.emailVerifiedAt ? t('emailVerified') : t('emailNotVerified')}
            </p>
          </div>
          <Input label={tch('fullName')} required autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
          <Input label={tch('phone')} required type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
        </div>
      </Card>
      <Card>
        <CardTitle>{t('business')}</CardTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={tch('companyName')} autoComplete="organization" value={form.companyName} onChange={set('companyName')} error={errors.companyName} />
          <Input label={tch('taxCode')} value={form.taxCode} onChange={set('taxCode')} error={errors.taxCode} />
          <Input label={tch('address')} autoComplete="street-address" value={form.address} onChange={set('address')} error={errors.address} className="sm:col-span-2" />
          <Input label={tch('ward')} value={form.ward} onChange={set('ward')} error={errors.ward} />
          <Input label={tch('district')} value={form.district} onChange={set('district')} error={errors.district} />
          <Input label={tch('province')} value={form.province} onChange={set('province')} error={errors.province} />
        </div>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={busy}>
          {busy ? tc('saving') : tc('save')}
        </Button>
      </div>
    </form>
  );
}
