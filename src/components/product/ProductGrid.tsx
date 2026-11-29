import ProductItem from '@/components/product/ProductItem';
import { Product } from '@/sanity.types';
import React from 'react';

type ProductGridProps = {
    products: Product[];
};

const ProductGrid = ({ products }: ProductGridProps) => {
    return (
        <div className='grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'>
            {products.map((product) => (
                <ProductItem key={product._id} product={product} />
            ))}
        </div>
    );
};

export default ProductGrid;
