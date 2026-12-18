import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Camera, Mail, MapPin, Phone } from 'lucide-react';
import { CONTACT, formatPhone } from '@/lib/contact';
import { FacebookIcon, ZaloIcon } from '@/components/brand/SocialIcons';
import { serverApi } from '@/lib/server-api';
import type { StoreSettings } from '@/lib/types';
import { POLICY_PAGES } from '@/lib/site';
import { XqMark } from '@b2b/ui';

export async function Footer() {
  const [t, th, tc, settings] = await Promise.all([
    getTranslations('footer'),
    getTranslations('header'),
    getTranslations('common'),
    serverApi<StoreSettings>('/store/settings', { revalidate: 300 }),
  ]);
  const company = settings?.company;
  const social = settings?.social;
  const socials = [
    { href: social?.zalo || CONTACT.zaloUrl, label: `Zalo ${formatPhone(CONTACT.zaloPhone)}`, icon: <ZaloIcon className="size-9" /> },
    { href: social?.facebook || CONTACT.facebookUrl, label: 'Facebook', icon: <FacebookIcon className="size-9" /> },
    { href: social?.instagram, label: 'Instagram', icon: <Camera className="size-4" aria-hidden /> },
  ].filter((s) => s.href);
  const name = company?.name || tc('brand');
  const link = 'text-sm text-brand-100/80 hover:text-white';

  return (
    <footer className="mt-20 border-t-4 border-gold-400 bg-brand-950 text-brand-50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="flex items-center gap-2.5 text-lg font-bold text-white">
            <XqMark className="size-9 text-brand-600" />
            <span translate="no">{name}</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-brand-100/80">{t('about')}</p>
          {socials.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-200">{t('follow')}</p>
              <div className="flex gap-2">
                {socials.map(({ href, label, icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid size-9 place-items-center overflow-hidden rounded-xl bg-white/10 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {icon}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-200">{t('contact')}</h2>
          <ul className="mt-4 space-y-3 text-sm text-brand-100/80">
            {company?.address && (
              <li className="flex gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  <span className="sr-only">{t('address')}: </span>
                  {company.address}
                </span>
              </li>
            )}
            {company?.phone && (
              <li className="flex gap-2">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden />
                <a href={`tel:${company.phone.replace(/\s/g, '')}`} className="hover:text-white">
                  <span className="sr-only">{t('phone')}: </span>
                  {company.phone}
                </a>
              </li>
            )}
            <li className="flex gap-2">
              <ZaloIcon className="mt-0.5 size-4 shrink-0 rounded" />
              <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                Zalo: <span className="tabular-nums">{formatPhone(CONTACT.zaloPhone)}</span>
              </a>
            </li>
            {company?.email && (
              <li className="flex gap-2">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden />
                <a href={`mailto:${company.email}`} className="hover:text-white">
                  <span className="sr-only">{t('email')}: </span>
                  {company.email}
                </a>
              </li>
            )}
            {company?.taxCode && (
              <li>
                {t('taxCode')}: {company.taxCode}
              </li>
            )}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-200">{t('policies')}</h2>
          <ul className="mt-4 space-y-2.5">
            {POLICY_PAGES.map((p) => (
              <li key={p.slug}>
                <Link href={`/trang/${p.slug}`} className={link}>
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-200">{t('support')}</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link href="/san-pham" className={link}>
                {th('allProducts')}
              </Link>
            </li>
            <li>
              <Link href="/tra-cuu-don-hang" className={link}>
                {th('orderLookup')}
              </Link>
            </li>
            <li>
              <Link href="/gio-hang" className={link}>
                {th('cart')}
              </Link>
            </li>
            <li>
              <Link href="/tai-khoan" className={link}>
                {th('account')}
              </Link>
            </li>
            <li>
              <Link href="/tin-tuc" className={link}>
                {th('news')}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-brand-100/60 sm:px-6">{t('rights', { year: new Date().getFullYear(), name })}</p>
      </div>
    </footer>
  );
}
