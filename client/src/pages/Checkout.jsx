import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowLeft, CreditCard, Truck, CheckCircle, Package } from 'lucide-react';
import { apiFetch, assetUrl } from '../lib/api';

const Checkout = () => {
    const { cart, total, clearCart } = useCart();
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        notes: ''
    });
    const [loading, setLoading] = useState(false);
    const step = 1; // single-page checkout: the progress header always starts at step 1
    const [orderSuccess, setOrderSuccess] = useState(false);
    const [orderId, setOrderId] = useState(null);

    const freeShippingThreshold = 500;
    const shipping = total >= freeShippingThreshold ? 0 : 50;
    const finalTotal = total + shipping;

    if (!orderSuccess && cart.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-6 animate-fade-in-up">
                <div className="w-24 h-24 rounded-full bg-brand-100 flex items-center justify-center">
                    <ShoppingBag className="w-12 h-12 text-brand-400" />
                </div>
                <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">Your cart is empty</h2>
                <p className="text-neutral-500">Add some items before checking out.</p>
                <Link to="/shop" className="btn-primary inline-flex items-center gap-2">
                    Continue Shopping
                </Link>
            </div>
        );
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const orderData = {
                customer: formData,
                items: cart,
                total: finalTotal,
                user_id: user ? user.id : null
            };

            const res = await apiFetch('/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(user && { 'Authorization': `Bearer ${user.token}` })
                },
                body: JSON.stringify(orderData)
            });

            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setOrderId(data.orderId);
                setOrderSuccess(true);
                clearCart();
            } else {
                throw new Error(data.error || 'Failed to place order');
            }
        } catch (err) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Success State
    if (orderSuccess) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-6 animate-fade-in-up">
                <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center animate-bounce-in">
                    <CheckCircle className="w-12 h-12 text-green-500" />
                </div>
                <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">Order Placed Successfully!</h2>
                <p className="text-neutral-500 max-w-md">
                    Thank you for your order. Your order ID is <span className="font-bold text-brand-500">#{orderId}</span>
                </p>
                <div className="flex gap-4">
                    <Link to="/shop" className="btn-secondary">
                        Continue Shopping
                    </Link>
                    <Link to="/" className="btn-primary">
                        Go Home
                    </Link>
                </div>
            </div>
        );
    }

    // Steps indicator
    const steps = [
        { num: 1, label: 'Shipping', icon: Truck },
        { num: 2, label: 'Payment', icon: CreditCard },
        { num: 3, label: 'Confirm', icon: Package },
    ];

    return (
        <div className="max-w-4xl mx-auto">
            {/* Back Button */}
            <Link to="/cart" className="inline-flex items-center gap-2 text-neutral-600 hover:text-brand-500 mb-6 transition">
                <ArrowLeft className="w-4 h-4" />
                Back to Cart
            </Link>

            {/* Steps Indicator */}
            <div className="mb-10">
                <div className="flex items-center justify-center">
                    {steps.map((s, i) => (
                        <React.Fragment key={s.num}>
                            <div className="flex flex-col items-center">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center transition ${step >= s.num
                                        ? 'bg-brand-500 text-white'
                                        : 'bg-neutral-100 text-neutral-400'
                                    }`}>
                                    <s.icon className="w-5 h-5" />
                                </div>
                                <span className={`text-sm font-medium mt-2 ${step >= s.num ? 'text-neutral-900 dark:text-white' : 'text-neutral-400'
                                    }`}>
                                    {s.label}
                                </span>
                            </div>
                            {i < steps.length - 1 && (
                                <div className={`w-20 h-0.5 mx-4 ${step > s.num ? 'bg-brand-500' : 'bg-neutral-200'
                                    }`} />
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Form Section */}
                <div className="lg:col-span-2">
                    <form onSubmit={handleSubmit} className="glass rounded-3xl p-8 space-y-6 animate-fade-in-up">
                        <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Shipping Information</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-neutral-700">Full Name</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Ahmed Mohamed"
                                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-neutral-700">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="you@example.com"
                                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-neutral-700">Phone Number</label>
                            <input
                                required
                                type="tel"
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="+20 123 456 7890"
                                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 space-y-2">
                                <label className="block text-sm font-medium text-neutral-700">Address</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.address}
                                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                                    placeholder="Street address"
                                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-neutral-700">City</label>
                                <input
                                    required
                                    type="text"
                                    value={formData.city}
                                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                                    placeholder="Cairo"
                                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-neutral-700">Order Notes (Optional)</label>
                            <textarea
                                rows="3"
                                value={formData.notes}
                                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="Special instructions or delivery notes..."
                                className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all resize-none"
                            ></textarea>
                        </div>

                        {/* Payment Section (Placeholder) */}
                        <div className="pt-6 border-t border-neutral-100">
                            <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-4">Payment Method</h2>
                            <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 text-sm">
                                💵 Cash on Delivery - Pay when you receive your order
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full btn-brand flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Processing Order...
                                </>
                            ) : (
                                <>
                                    <Package className="w-5 h-5" />
                                    Place Order - {finalTotal.toLocaleString()} EGP
                                </>
                            )}
                        </button>
                    </form>
                </div>

                {/* Order Summary Sidebar */}
                <div className="lg:col-span-1">
                    <div className="glass rounded-2xl p-6 space-y-4 sticky top-24 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <h3 className="font-bold text-lg text-neutral-900 dark:text-white">Order Summary</h3>

                        {/* Items */}
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                            {cart.map(item => (
                                <div key={item.id} className="flex gap-3">
                                    <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-neutral-100">
                                        <img src={assetUrl(item.image)} alt={item.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">{item.name}</p>
                                        <p className="text-xs text-neutral-500">Qty: {item.quantity}</p>
                                    </div>
                                    <p className="text-sm font-medium">{(item.price * item.quantity).toLocaleString()} EGP</p>
                                </div>
                            ))}
                        </div>

                        <hr className="border-neutral-100" />

                        {/* Totals */}
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Subtotal</span>
                                <span>{total.toLocaleString()} EGP</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Shipping</span>
                                <span className={shipping === 0 ? 'text-green-600' : ''}>
                                    {shipping === 0 ? 'Free' : `${shipping} EGP`}
                                </span>
                            </div>
                            <div className="flex justify-between text-lg font-bold pt-2 border-t border-neutral-100">
                                <span>Total</span>
                                <span className="gradient-primary-text">{finalTotal.toLocaleString()} EGP</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
