import { getI18n } from '@/i18n/server';
import { localizedTitle } from '@/i18n/localize';
import { formatPrice } from '@/i18n/currency';
import { Product } from '@/sanity.types';
import { urlFor } from '@/sanity/lib/image';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react'

type ProductItemProps = {
    product: Product;
}
const ProductItem = async ({ product }: ProductItemProps) => {
  const { locale, t } = await getI18n();
  const title = localizedTitle(product, locale);
  const soldCount = 100 + Math.abs(product._id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % 500);

  return (
    <div className='bg-white rounded-lg overflow-hidden relative'>
        <div className='absolute top-2 end-2 z-10'>
            <span className='bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-bounce'>{t.product.hot}</span>
        </div>

        <div className='relative h-48 w-full'>
            {product.image && (
                <Image
                    src={urlFor(product.image).width(256).url()}
                    alt={title || t.product.imageAlt}
                    fill
                    className='object-contain p-2'
                    loading='lazy'
                />
            )}
        </div>

        <div className='p-4'>
            <h3 className='text-sm font-medium line-clamp-2 h-10 mb-1'>{title}</h3>
            <div className='flex flex-col'>
                <div className='flex items-center gap-2'>
                    <span className='text-lg font-bold text-red-500'>{formatPrice(product.price || 0, locale)}</span>
                    <span className='text-sm text-gray-400 line-through'>{formatPrice((product.price || 0) * 5, locale)}</span>
                </div>
                <div className='text-xs text-green-500 font-semibold mb-2'>
                    🔥 {t.product.soldLast24h(soldCount)}
                </div>
                <Link 
                    href={`/product/${product._id}`}
                    className='w-full text-center bg-gradient-to-r from-red-500 to-orange-500 text-white py-2 rounded-full text-sm font-bold hover:brightness-110 transition-all'
                >
                    {t.product.grabItNow}
                </Link>
                <div className='text-xs text-red-500 text-center mt-1 animate-pulse'>⚡ {t.product.limitedTimeOffer}</div>
            </div>
        </div>
    </div>
  )
}

export default ProductItem