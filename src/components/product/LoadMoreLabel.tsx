'use client';

import { Loader2 } from 'lucide-react';
import { useLinkStatus } from 'next/link';
import React from 'react';

/** Text inside the "Load more" link; shows a spinner while the next products load. */
const LoadMoreLabel = ({ label, loadingLabel }: { label: string; loadingLabel: string }) => {
    const { pending } = useLinkStatus();

    return pending ? (
        <span className='flex items-center gap-2' aria-live='polite'>
            <Loader2 className='h-4 w-4 animate-spin' />
            {loadingLabel}
        </span>
    ) : (
        <span>{label}</span>
    );
};

export default LoadMoreLabel;
