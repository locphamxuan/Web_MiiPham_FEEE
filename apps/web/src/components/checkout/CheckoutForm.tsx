'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Boxes, CreditCard, MessageCircle, ShoppingBag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { placeOrderSchema, submitRfqSchema, type PurchaseType } from '@b2b/shared';
import { api } from '@/lib/api';
import { useCart } from '@/providers/CartProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePricedCart } from '@/lib/use-priced-cart';
import type { ZaloContact } from '@/lib/contact';
import type { Customer } from '@/lib/types';
import { apiFieldErrors, clean, errorMessage, zodFieldErrors, type FieldErrors } from '@/lib/form';
import { Button, LinkButton } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { ContactFields, emptyContact, emptyShipping, PaymentMethodField, ShippingFields, type ContactValue, type ShippingValue } from './AddressFields';
import { CheckoutSummary } from './CheckoutSummary';
import { OptionCards } from './OptionCards';

/** retail / wholesale: order and pay now. zalo: send the list to staff and settle the order on Zalo. */
export type CheckoutMode = 'retail' | 'wholesale' | 'zalo';

const PURCHASE_TYPE: Record<Exclude<CheckoutMode, 'zalo'>, PurchaseType> = { retail: 'RETAIL', wholesale: 'WHOLESALE' };

const contactOf = (user: Customer): ContactValue => ({
  fullName: user.fullName,
  phone: user.phone ?? '',
  email: user.email,
  companyName: user.companyName ?? '',
  taxCode: user.taxCode ?? '',
});
const shippingOf = (user: Customer): ShippingValue => ({ address: user.address ?? '', ward: user.ward ?? '', district: user.district ?? '', province: user.province ?? '' });

/** Fills only the fields the customer has not typed in yet. */
const fillEmpty = <T extends object>(current: T, from: T): T => Object.fromEntries(Object.entries(current).map(([k, v]) => [k, v || from[k as keyof T]])) as T;

export function CheckoutForm({ initialMode, zalo }: Readonly<{ initialMode: CheckoutMode; zalo: ZaloContact }>) {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const tcart = useTranslations('cart');
  const router = useRouter();
  const { lines, ready, clear, setNote: setLineNote } = useCart();
  const { user, loading: authLoading } = useAuth();
  const { data: priced, loading: pricing } = usePricedCart(lines, ready);

  const [mode, setMode] = useState<CheckoutMode>(initialMode);
  const [contact, setContact] = useState<ContactValue>(emptyContact);
  const [shipping, setShipping] = useState<ShippingValue>(emptyShipping);
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'COD'>('BANK_TRANSFER');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const prefilled = useRef(false);

  useEffect(() => {
    if (!user || prefilled.current) return;
    prefilled.current = true;
    setContact((c) => fillEmpty(c, contactOf(user)));
    setShipping((s) => fillEmpty(s, shippingOf(user)));
  }, [user]);

  if (!ready || done) return <Spinner label={tc('loading')} />;
  if (!lines.length) {
    return <EmptyState icon={<ShoppingBag className="size-6" />} title={t('emptyCart')} action={<LinkButton href="/san-pham">{tcart('continue')}</LinkButton>} />;
  }

  const retail = mode === 'retail';
  const viaZalo = mode === 'zalo';
  const allowed = viaZalo ? priced?.canRequestQuote : priced?.canOrder;
  const blocked = priced != null && !allowed;

  const buildRequest = () => {
    // Company fields are hidden for retail: do not send values the customer cannot see.
    const business = retail ? { companyName: '', taxCode: '' } : {};
    const base = { contact: { ...clean({ ...contact, ...business }), email: contact.email.trim() }, note: note.trim() || undefined };
    if (viaZalo) {
      return submitRfqSchema.safeParse({ ...base, items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty, note: l.note?.trim() || undefined })) });
    }
    return placeOrderSchema.safeParse({
      ...base,
      shipping: clean({ ...shipping }),
      paymentMethod,
      purchaseType: PURCHASE_TYPE[mode],
      items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = buildRequest();
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      toast.error(t('fixErrors'));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await api<{ code: string; accessToken: string }>(viaZalo ? '/store/rfqs' : '/store/orders', { method: 'POST', body: parsed.data });
      setDone(true);
      clear();
      router.push(`/thanh-toan/thanh-cong?${new URLSearchParams({ type: viaZalo ? 'rfq' : 'order', code: res.code, t: res.accessToken })}`);
    } catch (err) {
      setErrors(apiFieldErrors(err));
      toast.error(errorMessage(err));
      setSubmitting(false);
    }
  };

  const loginHref = `/dang-nhap?next=${encodeURIComponent('/thanh-toan?mode=' + mode)}`;
  const sendLabel = viaZalo ? t('submitRfq') : t('placeOrder');

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Card as="section" className="space-y-5">
          <CardTitle className="mb-0">{t('purchaseTitle')}</CardTitle>
          <OptionCards
            name="purchase"
            legend={t('purchaseTitle')}
            value={retail ? 'retail' : 'wholesale'}
            onChange={setMode}
            options={[
              { value: 'retail', label: t('retail'), desc: t('retailDesc'), icon: ShoppingBag },
              { value: 'wholesale', label: t('wholesale'), desc: t('wholesaleDesc'), icon: Boxes },
            ]}
          />
          {!retail && (
            <div className="space-y-3 border-t border-line pt-5">
              <h3 className="text-sm font-semibold">{t('channelTitle')}</h3>
              <OptionCards
                name="channel"
                legend={t('channelTitle')}
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'wholesale', label: t('channelPay'), desc: t('channelPayDesc'), icon: CreditCard },
                  { value: 'zalo', label: t('channelZalo'), desc: t('channelZaloDesc'), icon: MessageCircle },
                ]}
              />
              <p className="text-sm text-muted">
                {t('zaloAsk')}{' '}
                <a href={zalo.url} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline">
                  {t('zaloDirect', { label: zalo.label })}
                </a>
              </p>
            </div>
          )}
        </Card>

        {!authLoading && (
          <p className="rounded-xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">
            {user ? (
              t('loggedInAs', { email: user.email })
            ) : (
              <>
                {t('loginPrompt')}{' '}
                <Link href={loginHref} className="font-medium text-brand-700 hover:underline">
                  {t('loginLink')}
                </Link>
              </>
            )}
          </p>
        )}

        <Card as="section">
          <CardTitle>{t('contact')}</CardTitle>
          <ContactFields value={contact} onChange={setContact} errors={errors} business={!retail} />
        </Card>

        {!viaZalo && (
          <>
            <Card as="section">
              <CardTitle>{t('shippingAddress')}</CardTitle>
              <ShippingFields value={shipping} onChange={setShipping} errors={errors} />
            </Card>
            <Card as="section">
              <CardTitle>{t('payment')}</CardTitle>
              <PaymentMethodField value={paymentMethod} onChange={setPaymentMethod} />
            </Card>
          </>
        )}

        <Card as="section">
          <Textarea
            label={t('note')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={viaZalo ? t('rfqNotePlaceholder') : t('notePlaceholder')}
            maxLength={viaZalo ? 2000 : 1000}
            error={errors.note}
            rows={4}
          />
        </Card>
      </div>

      <aside className="h-fit lg:sticky lg:top-40">
        <CheckoutSummary lines={lines} priced={priced} onLineNote={viaZalo ? setLineNote : undefined}>
          {blocked && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{viaZalo ? tcart('cannotQuote') : t('orderBlocked')}</p>}
          <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting} disabled={pricing || blocked}>
            {submitting ? t('submitting') : sendLabel}
          </Button>
        </CheckoutSummary>
      </aside>
    </form>
  );
}
