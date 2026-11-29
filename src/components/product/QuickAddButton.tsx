'use client';

import { useI18n } from '@/i18n/I18nProvider';
import { convertPrice, getCurrency } from '@/i18n/currency';
import { localizedTitle } from '@/i18n/localize';
import { Product } from '@/sanity.types';
import { urlFor } from '@/sanity/lib/image';
import { useCartStore } from '@/stores/cart-store';
import { Check, Loader2, ShoppingCart } from 'lucide-react';
import React, { useState } from 'react';
import { useShallow } from 'zustand/shallow';

/** Small cart button on a product card: adds one item without leaving the page. */
const QuickAddButton = ({ product }: { product: Product }) => {
    const { locale, t } = useI18n();
    const { cartId, addItem } = useCartStore(
        useShallow((state) => ({ cartId: state.cartId, addItem: state.addItem }))
    );
    const [status, setStatus] = useState<'idle' | 'adding' | 'added'>('idle');

    if (!product.price || !product.image) {
        return null;
    }
    const title = localizedTitle(product, locale);

    const handleClick = async () => {
        if (status !== 'idle' || !product.price || !product.image) {
            return;
        }
        setStatus('adding');
        try {
            await addItem({
                id: product._id,
                title,
                price: product.price,
                image: urlFor(product.image).url(),
                quantity: 1,
            });

            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const umami = (window as any).umami;
                umami?.track('add_to_cart', {
                    cartId,
                    productId: product._id,
                    productName: title,
                    price: convertPrice(product.price, locale),
                    currency: getCurrency(locale),
                });
            } catch {}

            setStatus('added');
            setTimeout(() => setStatus('idle'), 1500);
        } catch {
            setStatus('idle');
        }
    };

    return (
        <button
            type='button'
            onClick={handleClick}
            disabled={status === 'adding'}
            aria-label={status === 'added' ? t.product.added : t.product.quickAdd(title)}
            title={status === 'added' ? t.product.added : undefined}
            className={`
                flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors
                ${status === 'added'
                    ? 'border-green-600 bg-green-600 text-white'
                    : 'border-gray-300 text-gray-800 hover:border-gray-900 hover:bg-gray-900 hover:text-white'}
            `}
        >
            {status === 'adding' && <Loader2 className='h-4 w-4 animate-spin' />}
            {status === 'added' && <Check className='h-4 w-4' />}
            {status === 'idle' && <ShoppingCart className='h-4 w-4' />}
        </button>
    );
};

export default QuickAddButton;
