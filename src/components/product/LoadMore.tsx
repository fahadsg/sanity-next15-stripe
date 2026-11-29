import { getI18n } from '@/i18n/server';
import { MAX_LIMIT, PAGE_SIZE } from '@/lib/pagination';
import Link from 'next/link';
import LoadMoreLabel from './LoadMoreLabel';
import React from 'react';

type LoadMoreProps = {
    /** How many products are on the page now. */
    shown: number;
    /** How many products match in total. */
    total: number;
    /** The current ?limit= value. */
    limit: number;
    /** Page path, e.g. "/" or "/category/laptops". */
    pathname: string;
    /** Other query parameters to keep, e.g. { query: "shoes" } on the search page. */
    searchParams?: Record<string, string>;
};

/** "Showing X of Y" plus a link that loads PAGE_SIZE more products. */
const LoadMore = async ({ shown, total, limit, pathname, searchParams = {} }: LoadMoreProps) => {
    if (total === 0) {
        return null;
    }

    const { t } = await getI18n();
    const hasMore = shown < total && limit < MAX_LIMIT;
    const nextParams = new URLSearchParams({ ...searchParams, limit: String(limit + PAGE_SIZE) });

    return (
        <div className='flex flex-col items-center gap-3 mt-10'>
            <p className='text-sm text-gray-500'>{t.listing.showing(shown, total)}</p>
            {hasMore && (
                <Link
                    href={`${pathname}?${nextParams.toString()}`}
                    scroll={false}
                    prefetch={false}
                    className='bg-black text-white px-8 py-3 rounded-full font-bold hover:bg-gray-900 transition-colors'
                >
                    <LoadMoreLabel label={t.listing.loadMore} loadingLabel={t.listing.loadingMore} />
                </Link>
            )}
        </div>
    );
};

export default LoadMore;
