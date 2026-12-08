import React, { createContext, useContext, useState, useEffect } from 'react';
import { useProductUpdated } from '../lib/productEvents';

const CartContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
    const [cart, setCart] = useState(() => {
        const saved = localStorage.getItem('cart');
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        localStorage.setItem('cart', JSON.stringify(cart));
    }, [cart]);

    // Keep cart lines in sync with in-place product edits (name, image, price, stock).
    // Checkout re-prices from the database anyway; this keeps the displayed total honest.
    useProductUpdated((updated) => {
        setCart(prev => prev.some(item => item.id === updated.id)
            ? prev.map(item => item.id === updated.id
                ? { ...item, name: updated.name, image: updated.image, price: updated.price, stock: updated.stock }
                : item)
            : prev);
    });

    const maxFor = (item) => (Number.isFinite(item.stock) && item.stock > 0 ? item.stock : Infinity);

    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                return prev.map(item =>
                    item.id === product.id
                        ? { ...item, stock: product.stock ?? item.stock, quantity: Math.min(item.quantity + 1, maxFor({ ...item, stock: product.stock ?? item.stock })) }
                        : item
                );
            }
            return [...prev, { ...product, quantity: 1 }];
        });
    };

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const updateQuantity = (id, quantity) => {
        if (quantity < 1) return removeFromCart(id);
        setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: Math.min(quantity, maxFor(item)) } : item));
    };

    const clearCart = () => setCart([]);

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, total, count }}>
            {children}
        </CartContext.Provider>
    );
};
