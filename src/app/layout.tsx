import type { Metadata } from 'next';
import './globals.css';
import { Inter, Noto_Sans_Arabic } from 'next/font/google';
import Header from '@/components/layout/Header';
import { getCurrentSession } from '@/actions/auth';
import { SanityLive } from '@/sanity/lib/live';
import HeaderCategorySelector from '@/components/layout/HeaderCategorySelector';
import Cart from '@/components/cart/Cart';
import Script from 'next/script';
import { Suspense } from 'react';
import AnalyticsTracker from '@/components/layout/AnalyticsTracker';
import Footer from '@/components/layout/Footer';
import { getI18n } from '@/i18n/server';
import { getDirection } from '@/i18n/config';
import { I18nProvider } from '@/i18n/I18nProvider';


const inter = Inter({ subsets: ['latin'] });
const notoSansArabic = Noto_Sans_Arabic({ subsets: ['arabic'] });

export const generateMetadata = async (): Promise<Metadata> => {
    const { t } = await getI18n();
    return {
        title: t.meta.title,
        description: t.meta.description,
    };
};

const RootLayout = async ({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) => {
    const { user } = await getCurrentSession();
    const { locale } = await getI18n();
    const font = locale === 'ar' ? notoSansArabic : inter;

    return (
        <html lang={locale} dir={getDirection(locale)}>
            <body className={`${font.className} antialiased bg-white min-h-[125vh]`}>
              <I18nProvider locale={locale}>
                <Header 
                    user={user}
                    categorySelector={<HeaderCategorySelector />}
                />
                <Script
                    src="https://cloud.umami.is/script.js"
                    data-website-id="57fbb3fb-f5ec-4f0e-b6c2-54c901a44b37"
                    strategy="beforeInteractive"
                />

                <Suspense>
                    <AnalyticsTracker
                        user={user}
                    />
                </Suspense>

                {children}
                <Footer />

                <Cart />
                <SanityLive />
              </I18nProvider>
            </body>
        </html>
    );
};

export default RootLayout;