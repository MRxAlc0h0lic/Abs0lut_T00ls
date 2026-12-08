import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Sparkles, Truck } from 'lucide-react';
import { assetUrl } from '../lib/api';

const CartPage = () => {
    const { cart, removeFromCart, updateQuantity, total, count } = useCart();
    const navigate = useNavigate();

    const freeShippingThreshold = 500;
    const progressToFreeShipping = Math.min((total / freeShippingThreshold) * 100, 100);
    const amountToFreeShipping = Math.max(freeShippingThreshold - total, 0);

    if (cart.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-6 animate-fade-in-up">
                <div className="w-24 h-24 rounded-full bg-brand-100 flex items-center justify-center animate-float">
                    <ShoppingBag className="w-12 h-12 text-brand-400" />
                </div>
                <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">Your cart is empty</h2>
                <p className="text-neutral-500 max-w-md">
                    Looks like you haven't added anything yet. Start exploring our collection!
                </p>
                <Link to="/shop" className="btn-primary inline-flex items-center gap-2">
                    <span>Start Shopping</span>
                    <ArrowRight className="w-5 h-5" />
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-neutral-900 dark:text-white animate-fade-in-down">
                        Shopping Cart
                    </h1>
                    <p className="text-neutral-500 mt-1">{count} items in your cart</p>
                </div>
                <Link to="/shop" className="text-brand-500 font-medium hover:underline">
                    Continue Shopping
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Cart Items */}
                <div className="lg:col-span-2 space-y-4">
                    {cart.map((item, index) => (
                        <div
                            key={item.id}
                            className="flex gap-6 p-6 rounded-2xl glass card-hover animate-fade-in-up"
                            style={{ animationDelay: `${index * 0.1}s` }}
                        >
                            {/* Image */}
                            <div className="w-24 h-24 md:w-32 md:h-32 rounded-xl overflow-hidden flex-shrink-0 image-zoom">
                                <img
                                    src={assetUrl(item.image)}
                                    alt={item.name}
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            {/* Info */}
                            <div className="flex-grow min-w-0">
                                <Link to={`/product/${item.id}`}>
                                    <h3 className="font-bold text-lg text-neutral-900 dark:text-white hover:text-brand-500 transition truncate">
                                        {item.name}
                                    </h3>
                                </Link>
                                <p className="text-sm text-neutral-500 capitalize">{item.category}</p>
                                <p className="text-brand-500 font-bold mt-2">
                                    {item.price.toLocaleString()} EGP
                                </p>

                                {/* Quantity Controls - Mobile */}
                                <div className="flex items-center gap-3 mt-3 md:hidden">
                                    <div className="flex items-center rounded-lg border border-neutral-200 bg-white dark:bg-neutral-900">
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                            className="p-2 text-neutral-600 hover:text-brand-500 transition"
                                        >
                                            <Minus className="w-4 h-4" />
                                        </button>
                                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                            className="p-2 text-neutral-600 hover:text-brand-500 transition"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <button
                                        onClick={() => removeFromCart(item.id)}
                                        className="p-2 text-neutral-400 hover:text-brand-500 transition"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Quantity Controls - Desktop */}
                            <div className="hidden md:flex items-center gap-4">
                                <div className="flex items-center rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900">
                                    <button
                                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                        className="p-3 text-neutral-600 hover:text-brand-500 transition"
                                    >
                                        <Minus className="w-4 h-4" />
                                    </button>
                                    <span className="w-10 text-center font-bold">{item.quantity}</span>
                                    <button
                                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                        className="p-3 text-neutral-600 hover:text-brand-500 transition"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Subtotal & Remove - Desktop */}
                            <div className="hidden md:flex flex-col items-end justify-between">
                                <p className="text-xl font-bold gradient-primary-text">
                                    {(item.price * item.quantity).toLocaleString()} EGP
                                </p>
                                <button
                                    onClick={() => removeFromCart(item.id)}
                                    className="p-2 rounded-full text-neutral-400 hover:text-brand-500 hover:bg-brand-50 transition"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Order Summary */}
                <div className="lg:col-span-1">
                    <div className="sticky top-24 space-y-6">
                        <div className="glass rounded-2xl p-6 space-y-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                            <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Order Summary</h2>

                            {/* Free Shipping Progress */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                    <Truck className="w-4 h-4 text-brand-500" />
                                    {amountToFreeShipping > 0 ? (
                                        <span className="text-neutral-600">
                                            Add <span className="font-bold text-brand-500">{amountToFreeShipping.toLocaleString()} EGP</span> for free shipping!
                                        </span>
                                    ) : (
                                        <span className="text-green-600 font-medium flex items-center gap-1">
                                            <Sparkles className="w-4 h-4" />
                                            You've got free shipping!
                                        </span>
                                    )}
                                </div>
                                <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-500 gradient-primary"
                                        style={{ width: `${progressToFreeShipping}%` }}
                                    />
                                </div>
                            </div>

                            {/* Totals */}
                            <div className="space-y-3 pt-4 border-t border-neutral-100">
                                <div className="flex justify-between text-neutral-600">
                                    <span>Subtotal</span>
                                    <span>{total.toLocaleString()} EGP</span>
                                </div>
                                <div className="flex justify-between text-neutral-600">
                                    <span>Shipping</span>
                                    <span className={amountToFreeShipping === 0 ? 'text-green-600' : ''}>
                                        {amountToFreeShipping === 0 ? 'Free' : '50 EGP'}
                                    </span>
                                </div>
                                <div className="flex justify-between text-xl font-bold pt-3 border-t border-neutral-100">
                                    <span>Total</span>
                                    <span className="gradient-primary-text">
                                        {(total + (amountToFreeShipping === 0 ? 0 : 50)).toLocaleString()} EGP
                                    </span>
                                </div>
                            </div>

                            {/* Checkout Button */}
                            <button
                                onClick={() => navigate('/checkout')}
                                className="w-full btn-brand flex items-center justify-center gap-2 py-4 text-lg"
                            >
                                <span>Proceed to Checkout</span>
                                <ArrowRight className="w-5 h-5" />
                            </button>

                            {/* Trust Badges */}
                            <div className="flex items-center justify-center gap-4 pt-4 text-xs text-neutral-400">
                                <span>🔒 Secure Checkout</span>
                                <span>•</span>
                                <span>💳 Multiple Payment Options</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CartPage;
