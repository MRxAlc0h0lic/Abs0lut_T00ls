import React, { createContext, useContext, useEffect, useState } from 'react';
import { useProductUpdated } from '../lib/productEvents';

const WishlistContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
    const [wishlist, setWishlist] = useState(() => {
        try {
            const saved = localStorage.getItem('wishlist');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem('wishlist', JSON.stringify(wishlist));
    }, [wishlist]);

    useProductUpdated((updated) => {
        setWishlist(prev => prev.some(item => item.id === updated.id)
            ? prev.map(item => (item.id === updated.id ? { ...item, ...updated } : item))
            : prev);
    });

    const isInWishlist = (id) => wishlist.some(item => item.id === id);

    const toggleWishlist = (product) => {
        setWishlist(prev => {
            const exists = prev.some(item => item.id === product.id);
            if (exists) {
                return prev.filter(item => item.id !== product.id);
            }
            return [...prev, product];
        });
    };

    const removeFromWishlist = (id) => {
        setWishlist(prev => prev.filter(item => item.id !== id));
    };

    const clearWishlist = () => setWishlist([]);

    const count = wishlist.length;

    return (
        <WishlistContext.Provider value={{ wishlist, toggleWishlist, removeFromWishlist, clearWishlist, isInWishlist, count }}>
            {children}
        </WishlistContext.Provider>
    );
};

