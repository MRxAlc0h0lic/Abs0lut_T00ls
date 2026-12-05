import React from 'react';

// Cyber-themed loading spinner
export const LoadingSpinner = ({ size = 'md', text = '' }) => {
    const sizes = {
        sm: 'w-6 h-6',
        md: 'w-10 h-10',
        lg: 'w-16 h-16',
    };

    return (
        <div className="flex flex-col items-center justify-center gap-4">
            <div className={`relative ${sizes[size]}`}>
                {/* Outer ring */}
                <div className="absolute inset-0 rounded-full border-2 border-brand-400/20" />
                {/* Spinning gradient */}
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-brand-500 animate-spin" />
                {/* Inner petal */}
                <div className="absolute inset-2 flex items-center justify-center">
                    <span className="font-mono-tech text-brand-400 animate-pulse text-xs">&gt;_</span>
                </div>
            </div>
            {text && <p className="text-sm text-neutral-500">{text}</p>}
        </div>
    );
};

// Skeleton loader for product cards
export const ProductSkeleton = () => (
    <div className="animate-pulse">
        <div className="aspect-[3/4] rounded-2xl bg-neutral-200 mb-4" />
        <div className="space-y-3">
            <div className="h-5 bg-neutral-200 rounded-full w-3/4" />
            <div className="h-4 bg-neutral-200 rounded-full w-1/2" />
            <div className="h-6 bg-neutral-200 rounded-full w-1/3" />
        </div>
    </div>
);

// Grid skeleton for shop page
export const ProductGridSkeleton = ({ count = 8 }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {Array.from({ length: count }).map((_, i) => (
            <ProductSkeleton key={i} />
        ))}
    </div>
);

// Full page loading
export const PageLoader = () => (
    <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading..." />
    </div>
);

// Inline content skeleton
export const TextSkeleton = ({ lines = 3, className = '' }) => (
    <div className={`space-y-2 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
            <div
                key={i}
                className={`h-4 bg-neutral-200 rounded-full animate-pulse ${i === lines - 1 ? 'w-2/3' : 'w-full'
                    }`}
            />
        ))}
    </div>
);

// Button loading state
export const ButtonLoader = () => (
    <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        <span>Processing...</span>
    </div>
);

export default LoadingSpinner;
