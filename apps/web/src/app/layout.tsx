import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Toaster } from 'sonner';
import { CartProvider } from '@/providers/CartProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ContactDock } from '@/components/layout/ContactDock';
import { SITE_URL } from '@/lib/site';
import './globals.css';

const font = Be_Vietnam_Pro({ subsets: ['vietnamese', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-be-vietnam' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'XQ Beauty & Health – Mỹ phẩm, thực phẩm chức năng, sâm Hàn Quốc', template: '%s | XQ Beauty & Health' },
  description: 'Mỹ phẩm, thực phẩm chức năng và sâm Hàn Quốc. Mua lẻ từ 1 sản phẩm, giá sỉ cho spa, cửa hàng và đại lý.',
  openGraph: { type: 'website', locale: 'vi_VN', siteName: 'XQ Beauty & Health' },
};

export const viewport: Viewport = { themeColor: '#ffffff' };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const t = await getTranslations('common');
  return (
    <html lang="vi" className={font.variable}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white">
          {t('skipToContent')}
        </a>
        <NextIntlClientProvider>
          <AuthProvider>
            <CartProvider>
              <Header />
              <main id="main" className="flex-1">
                {children}
              </main>
              <Footer />
              <ContactDock />
            </CartProvider>
          </AuthProvider>
        </NextIntlClientProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
