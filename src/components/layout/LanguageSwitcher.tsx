'use client';

import { setLocale } from '@/i18n/actions';
import { useI18n } from '@/i18n/I18nProvider';
import { Languages } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useTransition } from 'react';

const LanguageSwitcher = () => {
    const { locale, t } = useI18n();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const switchLanguage = () => {
        startTransition(async () => {
            await setLocale(locale === 'ar' ? 'en' : 'ar');
            router.refresh();
        });
    };

    return (
        <button
            type='button'
            onClick={switchLanguage}
            disabled={isPending}
            aria-label={t.header.switchLanguageLabel}
            lang={locale === 'ar' ? 'en' : 'ar'}
            className='flex items-center gap-1 text-xs sm:text-sm font-medium text-gray-700 hover:text-gray-900 disabled:opacity-50'
        >
            <Languages className='h-4 w-4' />
            <span>{t.header.switchLanguage}</span>
        </button>
    );
};

export default LanguageSwitcher;
