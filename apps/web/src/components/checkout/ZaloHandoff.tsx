'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { ZaloContact } from '@/lib/contact';
import { ZaloIcon } from '@/components/brand/SocialIcons';
import { buttonClass } from '@/components/ui/Button';

/** Zalo links cannot carry a message, so the text to send is copied while the chat opens. */
export function ZaloHandoff({ code, zalo }: Readonly<{ code: string; zalo: ZaloContact }>) {
  const t = useTranslations('success');
  const message = t('zaloMessage', { code });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success(t('zaloCopied'));
    } catch {
      /* clipboard blocked: the message stays visible for manual copy */
    }
  };
  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-muted">{t('zaloDesc', { label: zalo.label })}</p>
      <p className="mx-auto max-w-md rounded-xl bg-brand-50 px-4 py-3 text-sm text-ink">{message}</p>
      <a href={zalo.url} target="_blank" rel="noopener noreferrer" onClick={copy} className={buttonClass('primary', 'lg')}>
        <ZaloIcon className="size-6 rounded-md" />
        {t('zaloOpen')}
      </a>
    </div>
  );
}
