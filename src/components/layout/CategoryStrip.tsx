import { localizedTitle } from '@/i18n/localize';
import { getI18n } from '@/i18n/server';
import { getCategoriesWithImage } from '@/sanity/lib/client';
import { urlFor } from '@/sanity/lib/image';
import { LayoutGrid } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';

/** Scrollable row of round category pictures, as on marketplace homepages. */
const CategoryStrip = async ({ activeSlug }: { activeSlug?: string }) => {
    const [categories, { locale, t }] = await Promise.all([getCategoriesWithImage(), getI18n()]);
    if (categories.length === 0) {
        return null;
    }

    const itemClass = 'flex w-[72px] shrink-0 snap-start flex-col items-center gap-1.5 text-center';
    const circleClass = (active: boolean) =>
        `relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-gray-100 ring-2 transition ${active ? 'ring-orange-600' : 'ring-transparent hover:ring-gray-300'}`;
    const labelClass = (active: boolean) =>
        `line-clamp-2 text-[11px] leading-tight ${active ? 'font-bold text-orange-600' : 'text-gray-700'}`;

    return (
        <nav aria-label={t.categoryStrip.title} className='border-b border-gray-100 bg-white'>
            <div className='container mx-auto px-3'>
                <ul className='flex snap-x gap-2 overflow-x-auto py-3 [scrollbar-width:none]'>
                    <li>
                        <Link href='/' className={itemClass} aria-current={!activeSlug ? 'page' : undefined}>
                            <span className={circleClass(!activeSlug)}>
                                <LayoutGrid className='h-6 w-6 text-gray-600' />
                            </span>
                            <span className={labelClass(!activeSlug)}>{t.categoryStrip.all}</span>
                        </Link>
                    </li>
                    {categories.map((category) => {
                        const slug = category.slug?.current;
                        if (!slug) return null;
                        const active = slug === activeSlug;
                        const title = localizedTitle(category, locale);
                        return (
                            <li key={category._id}>
                                <Link href={`/category/${slug}`} className={itemClass} aria-current={active ? 'page' : undefined}>
                                    <span className={circleClass(active)}>
                                        {category.image && (
                                            <Image
                                                src={urlFor(category.image).width(112).height(112).fit('crop').url()}
                                                alt=''
                                                fill
                                                sizes='56px'
                                                className='object-cover'
                                            />
                                        )}
                                    </span>
                                    <span className={labelClass(active)}>{title}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </nav>
    );
};

export default CategoryStrip;
