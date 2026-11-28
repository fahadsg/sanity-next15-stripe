import type { Locale } from './config';

type Translatable = {
    title?: string;
    titleAr?: string;
    description?: string;
    descriptionAr?: string;
};

/**
 * Picks the Arabic field of a Sanity document when the site is in Arabic
 * and that field is filled in, otherwise falls back to the English field.
 */
export const localizedTitle = (doc: Translatable | null | undefined, locale: Locale) =>
    (locale === 'ar' && doc?.titleAr?.trim()) || doc?.title || '';

export const localizedDescription = (doc: Translatable | null | undefined, locale: Locale) =>
    (locale === 'ar' && doc?.descriptionAr?.trim()) || doc?.description || '';
