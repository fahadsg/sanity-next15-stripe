import type { Locale } from './config';

/**
 * Prices are stored in US dollars in Sanity. The Saudi riyal is pegged to the
 * dollar at 3.75, so Arabic visitors see (and pay) the converted SAR price.
 */
export const USD_TO_SAR = 3.75;

/** Cart total (in USD) needed for free shipping, and the shipping fee below it. */
export const FREE_SHIPPING_THRESHOLD_USD = 15;
export const SHIPPING_FEE_USD = 5;

export type Currency = 'USD' | 'SAR';

export const getCurrency = (locale: Locale): Currency => (locale === 'ar' ? 'SAR' : 'USD');

/** Converts a USD price to the visitor's currency, rounded to 2 decimals. */
export const convertPrice = (usd: number, locale: Locale) => {
    const rate = getCurrency(locale) === 'SAR' ? USD_TO_SAR : 1;
    return Math.round(usd * rate * 100) / 100;
};

// Latin digits ("nu-latn") so numbers look the same as everywhere else on the site.
const numberLocale = (locale: Locale) => (locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US');

/** Formats an amount that is already in the given currency, e.g. "$12.99" or "48.71 ر.س.‏". */
export const formatMoney = (amount: number, currency: string, locale: Locale) =>
    new Intl.NumberFormat(numberLocale(locale), {
        style: 'currency',
        currency: currency.toUpperCase(),
    }).format(amount);

/** Formats a USD price in the visitor's currency, e.g. "$12.99" or "48.71 ر.س.‏". */
export const formatPrice = (usd: number, locale: Locale) =>
    formatMoney(convertPrice(usd, locale), getCurrency(locale), locale);

/** Formats a USD price in the visitor's currency without the symbol, e.g. "12.99" or "48.71". */
export const formatPriceNumber = (usd: number, locale: Locale) =>
    new Intl.NumberFormat(numberLocale(locale), {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(convertPrice(usd, locale));
