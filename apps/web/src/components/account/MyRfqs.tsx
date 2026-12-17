'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/form';
import type { Rfq } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { LinkButton } from '@/components/ui/Button';
import { RfqStatusBadge } from '@/components/order/StatusBadges';

export function MyRfqs() {
  const t = useTranslations('account');
  const tr = useTranslations('rfq');
  const tc = useTranslations('common');
  const [data, setData] = useState<Rfq[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Rfq[]>('/store/me/rfqs')
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const renderContent = () => {
    if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>;
    if (!data) return <Spinner label={tc('loading')} />;
    if (data.length === 0) {
      return <EmptyState icon={<FileText className="size-6" />} title={t('noRfqs')} action={<LinkButton href="/san-pham">{tc('viewAll')}</LinkButton>} />;
    }
    return (
      <ul className="space-y-3">
        {data.map((r) => {
          const openQuote = r.quotes.find((q) => q.token);
          return (
            <li key={r.code} className="rounded-card border border-line bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Link href={`/tai-khoan/yeu-cau-bao-gia/${r.code}?t=${r.accessToken}`} className="font-semibold text-ink hover:text-brand-700">
                    {r.code}
                  </Link>
                  <p className="text-xs text-muted">
                    {formatDate(r.createdAt, true)} · {t('itemsCount', { count: r.items.length })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <RfqStatusBadge status={r.status} />
                  {openQuote && (
                    <LinkButton href={`/bao-gia/${openQuote.token}`} size="sm">
                      {tr('viewQuote')}
                    </LinkButton>
                  )}
                  <LinkButton href={`/tai-khoan/yeu-cau-bao-gia/${r.code}?t=${r.accessToken}`} size="sm" variant="ghost">
                    {t('detail')}
                  </LinkButton>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('rfqs')}</h1>
      {renderContent()}
    </div>
  );
}
