import React from 'react';

const Star = ({ className }: { className: string }) => (
    <svg viewBox='0 0 20 20' aria-hidden='true' className={`shrink-0 ${className}`}>
        <path d='M10 1.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L10 14.9l-5.25 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z' fill='currentColor' />
    </svg>
);

/** Five small stars filled to `rating` (0-5); fills from the start side, so it reads right-to-left in Arabic. */
const StarRating = ({ rating, label }: { rating: number; label: string }) => {
    const percent = Math.max(0, Math.min(5, rating)) * 20;
    const stars = (className: string) => (
        <span className='flex w-max'>
            {[0, 1, 2, 3, 4].map((i) => <Star key={i} className={className} />)}
        </span>
    );

    return (
        <span className='relative inline-flex shrink-0' role='img' aria-label={label}>
            {stars('h-3 w-3 text-gray-200')}
            <span className='absolute inset-y-0 start-0 overflow-hidden' style={{ width: `${percent}%` }}>
                {stars('h-3 w-3 text-amber-400')}
            </span>
        </span>
    );
};

export default StarRating;
