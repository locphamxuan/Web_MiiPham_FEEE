import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Phone } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { splitPhones, zaloContact } from '@/lib/contact';
import { getStoreSettings } from '@/lib/store-settings';
import type { CategoryNode } from '@/lib/types';
import { SearchBox } from './SearchBox';
import { CartButton } from './CartButton';
import { AccountMenu } from './AccountMenu';
import { MobileMenu } from './MobileMenu';
import { CategoryMenu } from './CategoryMenu';
import { Logo } from './Logo';
import { cn } from '@/lib/format';

/** Nav link with a champagne underline that draws in on hover. */
const navLink =
  'relative after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-gold-400 after:transition-transform after:duration-300 hover:after:scale-x-100 rounded-full px-3 py-1.5 text-sm transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-400';

export async function Header() {
  const [t, categories, settings] = await Promise.all([
    getTranslations('header'),
    serverApi<CategoryNode[]>('/store/categories', { revalidate: 300 }),
    getStoreSettings(),
  ]);
  const cats = categories ?? [];
  const phones = splitPhones(settings?.company?.phone);
  const zalo = zaloContact(settings?.social?.zalo);

  // md:-top-9 lets the 2.25rem top bar scroll away while the rest of the header stays pinned.
  return (
    <header className="sticky top-0 z-40 border-b md:-top-9 border-line bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="hidden bg-brand-900 text-brand-50 md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-xs sm:px-6">
          <p className="truncate">{t('topbar')}</p>
          <div className="flex shrink-0 items-center gap-5">
            {phones.length > 0 && (
              <p className="inline-flex items-center gap-2.5">
                <Phone className="size-3.5" aria-hidden />
                <span className="sr-only">{t('hotline')}</span>
                {phones.map((p) => (
                  <a key={p.href} href={p.href} className="tabular-nums hover:text-white">
                    {p.label}
                  </a>
                ))}
              </p>
            )}
            <a href={zalo.url} target="_blank" rel="noopener noreferrer" className="hidden tabular-nums hover:text-white lg:inline">
              {zalo.label}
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
        <MobileMenu categories={cats} phones={phones} />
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
          <Link href="/san-pham" className={cn(navLink, 'font-medium text-ink')}>
            {t('allProducts')}
          </Link>
          {cats.slice(0, 5).map((c) => (
            <Link key={c.slug} href={`/danh-muc/${c.slug}`} className={cn(navLink, 'hidden text-ink/80 lg:inline-block')}>
              {c.name}
            </Link>
          ))}
          <Link href="/tin-tuc" className={cn(navLink, 'ml-auto text-ink/80')}>
            {t('news')}
          </Link>
        </div>
      </nav>
    </header>
  );
}
