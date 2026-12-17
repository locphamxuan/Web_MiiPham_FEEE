'use client';

import { Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { BankInfo } from '@/lib/types';
import { vietQrUrl } from '@/lib/site';
import { formatVnd } from '@/lib/format';

/** Bank account + VietQR image for a transfer. `amount` null = amount to be confirmed by staff. */
export function BankTransferInfo({ bank, amount, memo, qrUrl }: Readonly<{ bank: BankInfo; amount: number | null; memo: string; qrUrl?: string }>) {
  const t = useTranslations('success');
  const tc = useTranslations('common');
  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      toast.success(tc('copied'));
    } catch {
      /* clipboard unavailable */
    }
  };
  const rows: [string, string, boolean][] = [
    [t('bankName'), bank.bankName, false],
    [t('accountNo'), bank.accountNo, true],
    [t('accountName'), bank.accountName, false],
    ...(amount ? ([[t('amount'), formatVnd(amount), false]] as [string, string, boolean][]) : []),
    [t('memo'), memo, true],
  ];
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element -- external VietQR image, dynamic per order */}
      <img src={qrUrl ?? vietQrUrl(bank, amount, memo)} alt={t('qrAlt', { code: memo })} width={200} height={200} className="mx-auto rounded-2xl border border-line bg-white p-2" />
      <dl className="space-y-2.5 text-sm">
        {rows.map(([label, value, copyable]) => (
          <div key={label} className="flex items-center justify-between gap-3 rounded-xl bg-brand-50/60 px-3 py-2">
            <dt className="text-muted">{label}</dt>
            <dd className="flex items-center gap-1.5 font-semibold text-ink">
              {value}
              {copyable && (
                <button type="button" onClick={() => copy(value)} className="grid size-7 place-items-center rounded-full text-brand-600 hover:bg-white" aria-label={`${tc('copy')} ${label}`}>
                  <Copy className="size-3.5" aria-hidden />
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
