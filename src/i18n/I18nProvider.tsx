'use client';

import React, { createContext, useContext } from 'react';
import { defaultLocale, type Locale } from './config';
import { dictionaries } from './dictionaries';

const LocaleContext = createContext<Locale>(defaultLocale);

export const I18nProvider = ({ locale, children }: { locale: Locale; children: React.ReactNode }) => (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
);

/** Language and translations for client components. */
export const useI18n = () => {
    const locale = useContext(LocaleContext);
    return { locale, t: dictionaries[locale] };
};
