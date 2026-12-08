import { useEffect, useRef } from 'react';

// Lightweight app-wide notification that a product was edited in place, so every
// view showing it (cards, details page, admin list, cart) updates without a reload.
const EVENT = 'product-updated';

export const emitProductUpdated = (product) => {
    if (!product || product.id === undefined) return;
    window.dispatchEvent(new CustomEvent(EVENT, { detail: product }));
};

export const useProductUpdated = (handler) => {
    const ref = useRef(handler);
    useEffect(() => {
        ref.current = handler;
    });
    useEffect(() => {
        const listener = (e) => ref.current?.(e.detail);
        window.addEventListener(EVENT, listener);
        return () => window.removeEventListener(EVENT, listener);
    }, []);
};

// Replace a product inside a list, keeping list order.
export const replaceProduct = (list, updated) =>
    Array.isArray(list) ? list.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)) : list;
