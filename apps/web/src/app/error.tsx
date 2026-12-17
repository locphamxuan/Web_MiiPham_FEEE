'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button, LinkButton } from '@/components/ui/Button';

export default function ErrorPage({ error, reset }: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  const t = useTranslations('errors');
  const tc = useTranslations('common');
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-red-50 text-red-500">
        <AlertTriangle className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-2xl font-bold">{t('errorTitle')}</h1>
      <p className="mt-3 max-w-md text-muted">{t('errorDesc')}</p>
      <div className="mt-8 flex gap-3">
        <Button onClick={reset}>{tc('retry')}</Button>
        <LinkButton href="/" variant="outline">
          {t('backHome')}
        </LinkButton>
      </div>
    </div>
  );
}
