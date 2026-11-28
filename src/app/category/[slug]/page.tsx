import SalesCampaignBanner from '@/components/layout/SalesCampaignBanner';
import ProductGrid from '@/components/product/ProductGrid';
import { getI18n } from '@/i18n/server';
import { localizedDescription, localizedTitle } from '@/i18n/localize';
import { getCategoryBySlug, getProductsByCategorySlug } from '@/sanity/lib/client';
import React from 'react';

type CategoryPageProps = {
    params: Promise<{ slug: string }>;
};
const CategoryPage = async ({ params }: CategoryPageProps) => {
    const { slug } = await params;

    const [category, products, { locale, t }] = await Promise.all([getCategoryBySlug(slug), getProductsByCategorySlug(slug), getI18n()]);

    return (
        <div>
            <SalesCampaignBanner />

            <div className='bg-red-50 p-4'>
                <div className='container mx-auto'>
                    <h1 className='text-2xl md:text-3xl font-bold text-center text-red-600 mb-2'>{t.listing.categoryTitle(localizedTitle(category, locale))}</h1>
                    <p className='text-center text-red-500 text-sm md:text-base animate-pulse'>{t.listing.flashSaleEnding}</p>
                    <p className='text-center text-gray-600 text-xs mt-2'>{localizedDescription(category, locale)}</p>
                </div>
            </div>

            <div className='bg-yellow-50 py-3'>
                <div className='container mx-auto'>
                    <div className='flex items-center justify-center gap-4 text-sm'>
                        <div className='flex items-center gap-2'>
                            <span className='text-yellow-600'>🚚</span>
                            <span>{t.perks.freeShipping}</span>
                        </div>
                        <div className='flex items-center gap-2'>
                            <span className='text-yellow-600'>⭐️</span>
                            <span>{t.perks.topRated}</span>
                        </div>
                        <div className='flex items-center gap-2'>
                            <span className='text-yellow-600'>💰</span>
                            <span>{t.perks.bestPrices}</span>
                        </div>
                    </div>
                </div>
            </div>

            <section className='container mx-auto py-8'>
                <div className='text-center mb-8'>
                    <p className='text-sm text-gray-500'>{t.listing.dealsAvailable(products.length)}</p>
                </div>

                <ProductGrid products={products} />
            </section>
        </div>
    );
};

export default CategoryPage;