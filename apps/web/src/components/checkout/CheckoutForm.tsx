'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FileText, ShoppingBag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { placeOrderSchema, submitRfqSchema } from '@b2b/shared';
import { api } from '@/lib/api';
import { useCart } from '@/providers/CartProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePricedCart } from '@/lib/use-priced-cart';
import { apiFieldErrors, clean, errorMessage, zodFieldErrors, type FieldErrors } from '@/lib/form';
import { formatVnd, cn } from '@/lib/format';
import { Button, LinkButton } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { ContactFields, emptyContact, emptyShipping, PaymentMethodField, ShippingFields, type ContactValue, type ShippingValue } from './AddressFields';

type Mode = 'order' | 'rfq';

export function CheckoutForm({ initialMode }: Readonly<{ initialMode: Mode }>) {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const tcart = useTranslations('cart');
  const router = useRouter();
  const { lines, ready, clear, setNote: setLineNote } = useCart();
  const { user, loading: authLoading } = useAuth();
  const { data: priced, loading: pricing } = usePricedCart(lines, ready);

  const [mode, setMode] = useState<Mode>(initialMode);
  const [contact, setContact] = useState<ContactValue>(emptyContact);
  const [shipping, setShipping] = useState<ShippingValue>(emptyShipping);
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'COD'>('BANK_TRANSFER');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const prefilled = useRef(false);

  // Prefill from the logged-in customer once.
  useEffect(() => {
    if (!user || prefilled.current) return;
    prefilled.current = true;
    setContact((c) => ({
      fullName: c.fullName || user.fullName || '',
      phone: c.phone || user.phone || '',
      email: c.email || user.email || '',
      companyName: c.companyName || user.companyName || '',
      taxCode: c.taxCode || user.taxCode || '',
    }));
    setShipping((s) => ({
      address: s.address || user.address || '',
      ward: s.ward || user.ward || '',
      district: s.district || user.district || '',
      province: s.province || user.province || '',
    }));
  }, [user]);

  if (!ready || done) return <Spinner label={tc('loading')} />;
  if (!lines.length) {
    return <EmptyState icon={<ShoppingBag className="size-6" />} title={t('emptyCart')} action={<LinkButton href="/san-pham">{tcart('continue')}</LinkButton>} />;
  }

  const orderBlocked = mode === 'order' && priced != null && !priced.canOrder;
  const rfqBlocked = mode === 'rfq' && priced != null && !priced.canRequestQuote;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = clean({ ...contact });
    const contactPayload = { ...c, email: contact.email.trim() };
    const items = lines.map((l) => ({ variantId: l.variantId, qty: l.qty }));
    const body =
      mode === 'order'
        ? { contact: contactPayload, shipping: clean({ ...shipping }), paymentMethod, note: note.trim() || undefined, items }
        : { contact: contactPayload, note: note.trim() || undefined, items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty, note: l.note?.trim() || undefined })) };
    const parsed = (mode === 'order' ? placeOrderSchema : submitRfqSchema).safeParse(body);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      toast.error(t('fixErrors'));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await api<{ code: string; accessToken: string }>(mode === 'order' ? '/store/orders' : '/store/rfqs', { method: 'POST', body: parsed.data });
      setDone(true);
      clear();
      const qs = new URLSearchParams({ type: mode, code: res.code, t: res.accessToken });
      if (mode === 'order') qs.set('pm', paymentMethod);
      router.push(`/thanh-toan/thanh-cong?${qs}`);
    } catch (err) {
      setErrors(apiFieldErrors(err));
      toast.error(errorMessage(err));
      setSubmitting(false);
    }
  };

  const loginNext = mode === 'rfq' ? '/thanh-toan?mode=rfq' : '/thanh-toan';

  const linePrice = (p: { lineTotal: number | null } | undefined) => {
    if (!p) return '…';
    return p.lineTotal == null ? tc('contactPrice') : formatVnd(p.lineTotal);
  };

  const submitLabel = () => {
    if (submitting) return t('submitting');
    return mode === 'order' ? t('placeOrder') : t('submitRfq');
  };

  const tab = (m: Mode, Icon: typeof ShoppingBag, label: string, desc: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className={cn(
        'flex flex-1 items-start gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-brand-400',
        mode === m ? 'border-brand-500 bg-brand-50 shadow-sm' : 'border-line bg-white hover:border-brand-300',
      )}
    >
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', mode === m ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-600')}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-xs text-muted">{desc}</span>
      </span>
    </button>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div role="tablist" aria-label={t('title')} className="flex flex-col gap-3 sm:flex-row">
          {tab('order', ShoppingBag, t('modeOrder'), t('modeOrderDesc'))}
          {tab('rfq', FileText, t('modeRfq'), t('modeRfqDesc'))}
        </div>

        {!authLoading && (
          <p className="rounded-xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">
            {user ? (
              t('loggedInAs', { email: user.email })
            ) : (
              <>
                {t('loginPrompt')}{' '}
                <Link href={`/dang-nhap?next=${encodeURIComponent(loginNext)}`} className="font-medium text-brand-700 hover:underline">
                  {t('loginLink')}
                </Link>
              </>
            )}
          </p>
        )}

        <Card as="section">
          <CardTitle>
            {t('contact')} & {t('business').toLowerCase()}
          </CardTitle>
          <ContactFields value={contact} onChange={setContact} errors={errors} />
        </Card>

        {mode === 'order' && (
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
            placeholder={mode === 'order' ? t('notePlaceholder') : t('rfqNotePlaceholder')}
            maxLength={mode === 'order' ? 1000 : 2000}
            error={errors.note}
            rows={4}
          />
        </Card>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-40">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">{t('yourOrder')}</h2>
            <Link href="/gio-hang" className="text-sm font-medium text-brand-700 hover:underline">
              {t('editCart')}
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {lines.map((l) => {
              const p = priced?.items.find((i) => i.variantId === l.variantId);
              return (
                <li key={l.variantId} className="py-3">
                  <div className="flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium leading-snug text-ink">{p?.productName ?? l.productName}</p>
                      <p className="text-xs text-muted">
                        {p?.variantName ?? l.variantName} × {l.qty}
                      </p>
                      {p && p.problems.length > 0 && <p className="mt-1 text-xs text-red-600">{p.problems.map((x) => tcart(`problem_${x}`, { moq: p.moq })).join(' · ')}</p>}
                    </div>
                    <p className="shrink-0 font-medium">{linePrice(p)}</p>
                  </div>
                  {mode === 'rfq' && (
                    <Input
                      label={<span className="text-xs font-normal text-muted">{t('lineNote')}</span>}
                      value={l.note ?? ''}
                      onChange={(e) => setLineNote(l.variantId, e.target.value)}
                      maxLength={500}
                      className="mt-2"
                    />
                  )}
                </li>
              );
            })}
          </ul>
          <dl className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{tcart('subtotal')}</dt>
              <dd className="font-semibold">{priced ? formatVnd(priced.subtotal) : '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{tcart('shipping')}</dt>
              <dd className="text-muted">{tcart('shippingNote')}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">{t('shippingConfirm')}</p>
          {orderBlocked && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{t('orderBlocked')}</p>}
          {rfqBlocked && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{tcart('cannotQuote')}</p>}
          <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting} disabled={pricing || orderBlocked || rfqBlocked}>
            {submitLabel()}
          </Button>
        </Card>
      </aside>
    </form>
  );
}
