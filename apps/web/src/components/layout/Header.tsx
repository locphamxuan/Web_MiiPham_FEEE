import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Phone } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { CONTACT, formatPhone } from '@/lib/contact';
import type { CategoryNode, StoreSettings } from '@/lib/types';
import { SearchBox } from './SearchBox';
import { CartButton } from './CartButton';
import { AccountMenu } from './AccountMenu';
import { MobileMenu } from './MobileMenu';
import { CategoryMenu } from './CategoryMenu';
import { Logo } from './Logo';

export async function Header() {
  const [t, categories, settings] = await Promise.all([
    getTranslations('header'),
    serverApi<CategoryNode[]>('/store/categories', { revalidate: 300 }),
    serverApi<StoreSettings>('/store/settings', { revalidate: 300 }),
  ]);
  const cats = categories ?? [];
  const phone = settings?.company?.phone;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="hidden bg-brand-900 text-brand-50 md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-xs sm:px-6">
          <p className="truncate">{t('topbar')}</p>
          <div className="flex shrink-0 items-center gap-5">
            {phone && (
              <a href={`tel:${phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-white">
                <Phone className="size-3.5" aria-hidden />
                {t('hotline', { phone })}
              </a>
            )}
            <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              Zalo <span className="tabular-nums">{formatPhone(CONTACT.zaloPhone)}</span>
            </a>
            <Link href="/tra-cuu-don-hang" className="hover:text-white">
              {t('orderLookup')}
            </Link>
            <Link href="/tin-tuc" className="hover:text-white">
              {t('news')}
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 md:h-20 md:gap-6">
        <MobileMenu categories={cats} phone={phone} />
        <Logo />
        <div className="hidden flex-1 md:block">
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <AccountMenu />
          <CartButton />
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchBox />
      </div>

      <nav aria-label={t('categories')} className="hidden border-t border-line md:block">
        <div className="mx-auto flex h-12 max-w-7xl items-center gap-1 px-4 sm:px-6">
          <CategoryMenu categories={cats} />
          <Link href="/san-pham" className="rounded-full px-3 py-1.5 text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-700">
            {t('allProducts')}
          </Link>
          {cats.slice(0, 5).map((c) => (
            <Link key={c.slug} href={`/danh-muc/${c.slug}`} className="hidden rounded-full px-3 py-1.5 text-sm text-ink/80 hover:bg-brand-50 hover:text-brand-700 lg:inline-block">
              {c.name}
            </Link>
          ))}
          <Link href="/tin-tuc" className="ml-auto rounded-full px-3 py-1.5 text-sm text-ink/80 hover:bg-brand-50 hover:text-brand-700">
            {t('news')}
          </Link>
        </div>
      </nav>
    </header>
  );
}
