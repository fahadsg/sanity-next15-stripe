import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from './config';
import { dictionaries } from './dictionaries';

/** The visitor's language, read from the `locale` cookie (English by default). */
export const getLocale = cache(async (): Promise<Locale> => {
    const value = (await cookies()).get(LOCALE_COOKIE)?.value;
    return isLocale(value) ? value : defaultLocale;
});

/** Language and translations for server components and server actions. */
export const getI18n = async () => {
    const locale = await getLocale();
    return { locale, t: dictionaries[locale] };
};
