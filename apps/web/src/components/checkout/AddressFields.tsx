'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/Field';
import type { FieldErrors } from '@/lib/form';

export interface ContactValue {
  fullName: string;
  phone: string;
  email: string;
  companyName: string;
  taxCode: string;
}
export interface ShippingValue {
  address: string;
  ward: string;
  district: string;
  province: string;
}

export const emptyContact: ContactValue = { fullName: '', phone: '', email: '', companyName: '', taxCode: '' };
export const emptyShipping: ShippingValue = { address: '', ward: '', district: '', province: '' };

export function ContactFields({ value, onChange, errors, prefix = 'contact', business = true }: Readonly<{ value: ContactValue; onChange: (v: ContactValue) => void; errors: FieldErrors; prefix?: string; business?: boolean }>) {
  const t = useTranslations('checkout');
  const set = (k: keyof ContactValue) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input label={t('fullName')} required autoComplete="name" value={value.fullName} onChange={set('fullName')} error={errors[`${prefix}.fullName`]} className="sm:col-span-2" />
      <Input label={t('phone')} required type="tel" autoComplete="tel" inputMode="tel" value={value.phone} onChange={set('phone')} error={errors[`${prefix}.phone`]} />
      <Input label={t('email')} type="email" autoComplete="email" value={value.email} onChange={set('email')} error={errors[`${prefix}.email`]} hint={t('emailHint')} />
      {business && (
        <>
          <Input label={t('companyName')} autoComplete="organization" value={value.companyName} onChange={set('companyName')} error={errors[`${prefix}.companyName`]} />
          <Input label={t('taxCode')} value={value.taxCode} onChange={set('taxCode')} error={errors[`${prefix}.taxCode`]} />
        </>
      )}
    </div>
  );
}

export function ShippingFields({ value, onChange, errors, prefix = 'shipping' }: Readonly<{ value: ShippingValue; onChange: (v: ShippingValue) => void; errors: FieldErrors; prefix?: string }>) {
  const t = useTranslations('checkout');
  const set = (k: keyof ShippingValue) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input label={t('address')} required autoComplete="street-address" value={value.address} onChange={set('address')} error={errors[`${prefix}.address`]} className="sm:col-span-2" />
      <Input label={t('ward')} autoComplete="address-level3" value={value.ward} onChange={set('ward')} error={errors[`${prefix}.ward`]} />
      <Input label={t('district')} autoComplete="address-level2" value={value.district} onChange={set('district')} error={errors[`${prefix}.district`]} />
      <Input label={t('province')} required autoComplete="address-level1" value={value.province} onChange={set('province')} error={errors[`${prefix}.province`]} className="sm:col-span-2" />
    </div>
  );
}

export function PaymentMethodField({ value, onChange }: Readonly<{ value: 'BANK_TRANSFER' | 'COD'; onChange: (v: 'BANK_TRANSFER' | 'COD') => void }>) {
  const t = useTranslations('checkout');
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="sr-only">{t('payment')}</legend>
      {(['BANK_TRANSFER', 'COD'] as const).map((m) => (
        <label
          key={m}
          className={`grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 rounded-2xl border p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-400 ${value === m ? 'border-brand-500 bg-brand-50' : 'border-line bg-white hover:border-brand-300'}`}
        >
          <input type="radio" name="paymentMethod" value={m} checked={value === m} onChange={() => onChange(m)} className="row-span-2 mt-1 accent-brand-600" />
          <span className="text-sm font-medium text-ink">{t(m)}</span>
          <span className="mt-0.5 text-xs text-muted">{t(`${m}_desc`)}</span>
        </label>
      ))}
    </fieldset>
  );
}
