import QuickAddButton from '@/components/product/QuickAddButton';
import StarRating from '@/components/product/StarRating';
import { formatPrice } from '@/i18n/currency';
import { localizedTitle } from '@/i18n/localize';
import { getI18n } from '@/i18n/server';
import { Product } from '@/sanity.types';
import { urlFor } from '@/sanity/lib/image';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';

/** The "original" price shown crossed out is 5x the price, i.e. 80% off (same as the product page). */
const ORIGINAL_PRICE_MULTIPLIER = 5;
const DISCOUNT_PERCENT = Math.round((1 - 1 / ORIGINAL_PRICE_MULTIPLIER) * 100);

type ProductItemProps = {
    product: Product;
};

const ProductItem = async ({ product }: ProductItemProps) => {
    const { locale, t } = await getI18n();
    const title = localizedTitle(product, locale);
    const price = product.price || 0;
    const href = `/product/${product._id}`;
    const soldCount = 100 + Math.abs(product._id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 500);

    return (
        <div className='group flex flex-col'>
            <Link href={href} className='relative block aspect-square overflow-hidden rounded-lg bg-gray-50'>
                {product.image && (
                    <Image
                        src={urlFor(product.image).width(400).height(400).fit('crop').url()}
                        alt={title || t.product.imageAlt}
                        fill
                        sizes='(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw'
                        className='object-cover transition-transform duration-300 group-hover:scale-105'
                    />
                )}
                <span dir='ltr' className='absolute top-2 start-2 rounded bg-orange-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white'>
                    {t.product.discount(DISCOUNT_PERCENT)}
                </span>
            </Link>

            <div className='mt-2 flex flex-1 flex-col gap-1'>
                <Link href={href} className='hover:underline'>
                    <h3 className='line-clamp-2 min-h-[2.5em] text-[13px] leading-[1.25em] text-gray-800'>{title}</h3>
                </Link>

                <div className='flex items-center justify-between gap-2'>
                    <div className='flex min-w-0 flex-wrap items-baseline gap-x-1.5'>
                        <span className='text-base font-bold text-orange-600'>{formatPrice(price, locale)}</span>
                        <span className='text-[11px] text-gray-400 line-through'>{formatPrice(price * ORIGINAL_PRICE_MULTIPLIER, locale)}</span>
                    </div>
                    <QuickAddButton product={product} />
                </div>

                <div className='flex items-center gap-1.5 text-[11px] text-gray-500'>
                    {typeof product.rating === 'number' && (
                        <>
                            <StarRating rating={product.rating} label={t.product.ratingLabel(product.rating.toFixed(1))} />
                            <span>{product.rating.toFixed(1)}</span>
                            <span aria-hidden='true' className='text-gray-300'>|</span>
                        </>
                    )}
                    <span>{t.product.soldShort(soldCount)}</span>
                </div>
            </div>
        </div>
    );
};

export default ProductItem;
