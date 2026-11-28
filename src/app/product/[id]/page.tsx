import SalesCampaignBanner from '@/components/layout/SalesCampaignBanner';
import AddToCartButton from '@/components/product/AddToCartButton';
import { getI18n } from '@/i18n/server';
import { localizedDescription, localizedTitle } from '@/i18n/localize';
import { formatPrice, formatPriceNumber } from '@/i18n/currency';
import { getProductById } from '@/sanity/lib/client';
import { urlFor } from '@/sanity/lib/image';
import { Home, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react'

const ProductPage = async ({ params }: { params: Promise<{ id: string }> } ) => {
    const { id } = await params;
    const [product, { locale, t }] = await Promise.all([getProductById(id), getI18n()]);

    if(!product?.price) {
        return <div>{t.product.notFound}</div>;
    }

    const title = localizedTitle(product, locale);
    const description = localizedDescription(product, locale);

    const originalPrice = product.price * 5;

  return (
    <div className='bg-gray-50'>
        <SalesCampaignBanner />

        {/* Breadcrumb Navigation */}
        <div className='bg-white border-b border-gray-200'>
            <div className='container mx-auto py-3 px-4'>
                <div className='flex items-center gap-2 text-sm'>
                    <Link
                        href='/'
                        className='text-gray-600 hover:text-red-600 transition-colors flex items-center gap-1'
                    >
                        <Home className='w-4 h-4' />
                        <span>{t.product.home}</span>
                    </Link>
                    <ChevronRight className='w-4 h-4 text-gray-400 rtl:rotate-180' />
                    <span className='text-gray-400 truncate'>
                        {title}
                    </span>
                </div>
            </div>
        </div>

        {/* Product Sale Banner */}
        <div className='bg-gradient-to-r from-red-500/10 to-red-600/10 py-6 px-4'>
            <div className='container mx-auto'>
                <h1 className='text-2xl md:text-4xl font-bold text-center text-red-600 mb-3'>
                {t.product.flashSale80}
                </h1>
                <div className='flex flex-col items-center gap-2'>
                    <p className='text-center text-red-500 text-sm md:text-base font-semibold animate-pulse'>
                        {t.product.onlyItemsLeft(Math.floor(Math.random() * 10) + 1)}
                    </p>
                    <div className='bg-red-100 text-red-600 px-3 py-1 rounded-full text-sm'>
                        {t.product.offerEndsSoon}
                    </div>
                </div>
            </div>
        </div>

        {/* Guarantee Items */}
        <div className='bg-gradient-to-r from-yellow-500/10 to-yellow-600/10 py-4'>
            <div className='container mx-auto'>
                <div className='flex flex-wrap items-center justify-center gap-6 text-sm'>
                    <div className='flex items-center gap-2'>
                        <span className='text-yellow-600 text-xl'>🚚</span>
                        <span className='font-medium'>{t.product.freeExpressShipping}</span>
                    </div>
                    <div className='flex items-center gap-2'>
                        <span className='text-yellow-600 text-xl'>✨</span>
                        <span className='font-medium'>{t.product.satisfactionGuaranteed}</span>
                    </div>
                    <div className='flex items-center gap-2'>
                        <span className='text-yellow-600 text-xl'>🔒</span>
                        <span className='font-medium'>{t.product.secureCheckout}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Product Details */}
        <div className='container mx-auto py-8'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
                {/* Product image */}
                {product.image && (
                    <div className='bg-white rounded-2xl p-4 aspect-square overflow-hidden shadow-lg'>
                        <div className='relative aspect-square'>
                            <Image
                                fill
                                priority
                                className='object-cover hover:scale-105 transition-transform duration-300'
                                alt={title || t.product.imageAlt}
                                src={urlFor(product.image).url()}
                            />
                        </div>
                    </div>
                )}

                {/* Product information */}
                <div className='flex flex-col gap-4'>
                    <h1 className='text-2xl md:text-3xl font-bold text-gray-800'>
                        {title}
                    </h1>
                    <p className='text-gray-600'>
                        {description}
                    </p>

                    {/* Price section */}
                    <div className='flex flex-col gap-2 mt-4'>
                        <div className='flex items-center gap-3'>
                            <div dir='ltr' className='flex items-baseline gap-1'>
                                <span className='text-xs font-bold text-red-600'>{t.product.currencyPrefix}</span>
                                <span className='text-5xl font-black text-red-600 tracking-tight'>
                                    {formatPriceNumber(product.price, locale)}
                                </span>
                            </div>
                            <div className='flex flex-col'>
                                <span className='text-lg text-gray-400 line-through decoration-red-500/50 decoration-2'>
                                    {formatPrice(originalPrice, locale)}
                                </span>
                                <div className='flex items-center gap-2'>
                                    <span className='bg-red-600 text-white px-2 py-0.5 rounded text-sm font-bold animate-pulse'>
                                        -80%
                                    </span>
                                    <span className='text-red-600 font-bold text-sm'>
                                        {t.product.megaSavings}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className='flex items-center gap-2 bg-red-50 p-2 rounded-lg'>
                            <span className='text-red-600 font-bold'>💰</span>
                            <span className='text-red-600 font-medium text-sm'>
                                {t.product.youSave(formatPrice(originalPrice - product.price, locale))}
                            </span>
                        </div>

                        <div className='flex items-center gap-2 text-xs text-gray-600'>
                            <span className='inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse'></span>
                            <span>{t.product.boughtLastHour(Math.floor(Math.random() * 50) + 20)}</span>
                        </div>
                    </div>

                    <div className='bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 p-4 rounded-xl mt-4'>
                        <div className='flex items-center gap-2 text-yellow-800'>
                            <span className='text-xl'>⚡️</span>
                            <span className='font-bold'>{t.product.limitedTimeOfferTitle}</span>
                        </div>
                        <div className='text-sm text-yellow-700 mt-1 font-medium'>
                            {t.product.orderBeforePriceChanges}
                        </div>
                    </div>

                    <AddToCartButton product={product} />

                    <div className='flex flex-col gap-3 mt-6 text-sm bg-white p-4 rounded-xl shadow-sm border border-gray-100'>
                        <div className='flex items-center gap-3 text-gray-700'>
                            <span className='bg-green-100 p-2 rounded-full'>✅</span>
                            <span className='font-medium'>{t.product.inStock}</span>
                        </div>
                        <div className='flex items-center gap-3 text-gray-700'>
                            <span className='bg-green-100 p-2 rounded-full'>🔄</span>
                            <span className='font-medium'>{t.product.moneyBack}</span>
                        </div>
                        <div className='flex items-center gap-3 text-gray-700'>
                            <span className='bg-green-100 p-2 rounded-full'>🛡️</span>
                            <span className='font-medium'>{t.product.securePayment}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  )
}

export default ProductPage