'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { contactSchema, shippingAddressSchema } from '@b2b/shared';
import { z } from 'zod';
import { api } from '@/lib/api';
import { apiFieldErrors, clean, errorMessage, zodFieldErrors, type FieldErrors } from '@/lib/form';
import type { PublicQuote } from '@/lib/types';
import { formatDate, formatVnd } from '@/lib/format';
import { Button, LinkButton } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Field';
import { ContactFields, PaymentMethodField, ShippingFields, emptyShipping, type ContactValue, type ShippingValue } from '@/components/checkout/AddressFields';
import { QuoteStatusBadge } from './StatusBadges';
import { useAuth } from '@/providers/AuthProvider';

const acceptSchema = z.object({
  contact: contactSchema.pick({ fullName: true, phone: true, email: true }),
  shipping: shippingAddressSchema,
  paymentMethod: z.enum(['BANK_TRANSFER', 'COD']),
  note: z.string().trim().max(1000).optional(),
});

export function QuoteView({ quote, token }: Readonly<{ quote: PublicQuote; token: string }>) {
  const t = useTranslations('quote');
  const to = useTranslations('order');
  const tc = useTranslations('common');
  const tch = useTranslations('checkout');
  const router = useRouter();
  const { user } = useAuth();
  const [panel, setPanel] = useState<'none' | 'accept' | 'reject'>('none');
  const [contact, setContact] = useState<ContactValue>({ fullName: quote.rfq.fullName, phone: quote.rfq.phone, email: quote.rfq.email ?? '', companyName: '', taxCode: '' });
  const [shipping, setShipping] = useState<ShippingValue>(
    user ? { address: user.address ?? '', ward: user.ward ?? '', district: user.district ?? '', province: user.province ?? '' } : emptyShipping,
  );
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'COD'>('BANK_TRANSFER');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ code: string; accessToken: string } | null>(null);

  const open = quote.status === 'SENT';

  const accept = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = acceptSchema.safeParse({
      contact: { fullName: contact.fullName.trim(), phone: contact.phone.trim(), email: contact.email.trim() },
      shipping: clean({ ...shipping }),
      paymentMethod,
      note: note.trim() || undefined,
    });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await api<{ code: string; accessToken: string }>(`/store/quotes/${encodeURIComponent(token)}/accept`, { method: 'POST', body: parsed.data });
      setResult(res);
      toast.success(t('accepted', { code: res.code }));
      router.refresh();
    } catch (err) {
      setErrors(apiFieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    setBusy(true);
    try {
      await api(`/store/quotes/${encodeURIComponent(token)}/reject`, { method: 'POST', body: { reason: reason.trim() || undefined } });
      toast.success(t('rejected'));
      setPanel('none');
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const order = result ?? quote.order;

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-ink sm:text-2xl">{t('title', { code: quote.code })}</h1>
            <p className="mt-1 text-sm text-muted">{t('forRfq', { code: quote.rfq.code })}</p>
          </div>
          <div className="text-right">
            <QuoteStatusBadge status={quote.status} />
            <p className="mt-2 text-sm text-muted">
              {t('validUntil')}: <span className="font-medium text-ink">{formatDate(quote.validUntil, true)}</span>
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">
          {t('customer')}: <span className="text-ink">{quote.rfq.fullName}</span> · {quote.rfq.phone}
          {quote.rfq.companyName && ` · ${quote.rfq.companyName}`}
        </p>
      </Card>

      {order && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-5" aria-hidden /> {t('accepted', { code: order.code })}
          </span>
          <LinkButton href={`/don-hang/${order.code}?t=${order.accessToken}`} size="sm">
            {t('viewOrder')}
          </LinkButton>
        </div>
      )}
      {!order && quote.status === 'REJECTED' && (
        <p className="flex items-center gap-2 rounded-2xl bg-stone-50 p-4 text-sm text-stone-700 ring-1 ring-stone-200">
          <XCircle className="size-5" aria-hidden /> {t('rejected')}
        </p>
      )}
      {quote.status === 'EXPIRED' && <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">{t('expired')}</p>}

      <Card>
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="px-2 py-2 font-medium">
                  {to('items')}
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  {to('qty')}
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  {to('unitPrice')}
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  {to('lineTotal')}
                </th>
              </tr>
            </thead>
            <tbody>
              {quote.items.map((i) => (
                <tr key={i.sku + i.variantName} className="border-b border-line last:border-0">
                  <td className="px-2 py-3">
                    <p className="font-medium">{i.productName}</p>
                    <p className="text-xs text-muted">
                      {i.variantName} · {i.sku}
                    </p>
                  </td>
                  <td className="px-2 py-3 text-right">{i.qty}</td>
                  <td className="px-2 py-3 text-right">{formatVnd(i.unitPrice)}</td>
                  <td className="px-2 py-3 text-right font-medium">{formatVnd(i.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="ml-auto mt-4 max-w-xs space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{to('subtotal')}</dt>
            <dd>{formatVnd(quote.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{to('shippingFee')}</dt>
            <dd>{formatVnd(quote.shippingFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-base">
            <dt className="font-semibold">{to('total')}</dt>
            <dd className="font-bold text-brand-700">{formatVnd(quote.total)}</dd>
          </div>
        </dl>
        {(quote.note || quote.terms) && (
          <div className="mt-6 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            {quote.note && (
              <div>
                <h2 className="mb-1 font-semibold">{t('note')}</h2>
                <p className="whitespace-pre-line text-ink/80">{quote.note}</p>
              </div>
            )}
            {quote.terms && (
              <div>
                <h2 className="mb-1 font-semibold">{t('terms')}</h2>
                <p className="whitespace-pre-line text-ink/80">{quote.terms}</p>
              </div>
            )}
          </div>
        )}
      </Card>

      {open && !order && (
        <>
          {panel === 'none' && (
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setPanel('reject')}>
                {t('reject')}
              </Button>
              <Button size="lg" onClick={() => setPanel('accept')}>
                {t('accept')}
              </Button>
            </div>
          )}
          {panel === 'accept' && (
            <form onSubmit={accept} noValidate>
              <Card className="space-y-6">
                <CardTitle className="mb-0">{t('acceptTitle')}</CardTitle>
                <ContactFields value={contact} onChange={setContact} errors={errors} business={false} />
                <div>
                  <h3 className="mb-3 text-sm font-semibold">{tch('shippingAddress')}</h3>
                  <ShippingFields value={shipping} onChange={setShipping} errors={errors} />
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold">{tch('payment')}</h3>
                  <PaymentMethodField value={paymentMethod} onChange={setPaymentMethod} />
                </div>
                <Textarea label={tch('note')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} error={errors.note} />
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                  <Button variant="ghost" onClick={() => setPanel('none')}>
                    {tc('cancel')}
                  </Button>
                  <Button type="submit" size="lg" loading={busy}>
                    {t('accept')}
                  </Button>
                </div>
              </Card>
            </form>
          )}
          {panel === 'reject' && (
            <Card className="space-y-4">
              <Textarea label={t('rejectReason')} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="ghost" onClick={() => setPanel('none')}>
                  {tc('cancel')}
                </Button>
                <Button variant="danger" loading={busy} onClick={reject}>
                  {t('confirmReject')}
                </Button>
              </div>
            </Card>
          )}
        </>
      )}
      {!open && !order && quote.status !== 'REJECTED' && quote.status !== 'EXPIRED' && <p className="text-center text-sm text-muted">{t('closed')}</p>}
    </div>
  );
}
