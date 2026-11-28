
import { getI18n } from '@/i18n/server';
import { localizedTitle } from '@/i18n/localize';
import { getAllCategories } from '@/sanity/lib/client';
import Link from 'next/link';
import React from 'react'

const HeaderCategorySelector = async () => {

    const [categories, { locale, t }] = await Promise.all([getAllCategories(), getI18n()]);

  return (
    <div className='relative inline-block'>
        <button className='peer group text-gray-700 hover:text-gray-900 text-sm font-medium flex items-center gap-1'>
            {t.header.categories}
            <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="16" 
                height="16" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2"
                strokeLinecap="round" 
                strokeLinejoin="round"
                className="transition-transform duration-200 group-hover:rotate-180"
            >
                <path d="m6 9 6 6 6-6"/>
            </svg>
        </button>

        <div className='absolute top-full start-0 pt-2 opacity-0 invisible peer-hover:opacity-100 peer-hover:visible hover:opacity-100 hover:visible transition-all duration'>
            <div className='w-64 bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden'>
                <div className='py-2 max-h-[70vh] overflow-y-auto'>
                    {categories.map((category) => (
                        <Link
                            key={category._id}
                            href={`/category/${category.slug?.current}`}
                            className='block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors duration-100'
                            prefetch
                        >
                            {localizedTitle(category, locale)}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    </div>
  )
}

export default HeaderCategorySelector
