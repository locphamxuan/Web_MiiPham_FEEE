'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { vnPhone } from '@b2b/shared';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import type { Order } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { OrderDetailView } from './OrderDetailView';

export function OrderLookup() {
  const t = useTranslations('order');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ code?: string; phone?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!code.trim()) errs.code = t('code');
    const ph = vnPhone.safeParse(phone);
    if (!ph.success) errs.phone = ph.error.issues[0]?.message;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    setFormError(null);
    try {
      setOrder(await api<Order>('/store/orders/lookup', { method: 'POST', body: { code: code.trim().toUpperCase(), phone: ph.data } }));
    } catch (err) {
      setOrder(null);
      setFormError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <Card className="mx-auto max-w-xl">
        <h1 className="text-2xl font-bold text-ink">{t('lookupTitle')}</h1>
        <p className="mt-1 text-sm text-muted">{t('lookupDesc')}</p>
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          <Input label={t('code')} required value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('codePlaceholder')} error={errors.code} autoCapitalize="characters" maxLength={30} />
          <Input label={t('phone')} required type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
          {formError && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
              {formError}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            <Search className="size-4" aria-hidden />
            {loading ? t('looking') : t('lookup')}
          </Button>
        </form>
      </Card>
      {order && (
        <div aria-live="polite">
          <OrderDetailView key={order.code} order={order} />
        </div>
      )}
    </div>
  );
}
