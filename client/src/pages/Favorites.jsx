import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight, Share2, ShoppingBag, X } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { assetUrl, publicUrl } from '../lib/api';

const Favorites = () => {
    const { wishlist, clearWishlist, removeFromWishlist } = useWishlist();
    const { addToCart } = useCart();
    const [message, setMessage] = useState(null);

    const showMessage = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage(null), 2500);
    };

    const copyToClipboard = async (text) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const el = document.createElement('textarea');
        el.value = text;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
    };

    const handleShareProduct = async (product) => {
        const url = `${window.location.origin}${publicUrl('product/')}${product.id}`;
        try {
            if (navigator.share) {
                await navigator.share({ title: product.name, url });
            } else {
                await copyToClipboard(url);
                showMessage('success', 'Product link copied.');
            }
        } catch {
            showMessage('error', 'Could not share this product.');
        }
    };

    const handleShareWishlist = async () => {
        if (!wishlist.length) return;
        const lines = wishlist.map(p => `${p.name}: ${window.location.origin}${publicUrl('product/')}${p.id}`);
        const text = lines.join('\n');
        try {
            if (navigator.share) {
                await navigator.share({ title: 'My Wishlist', text });
            } else {
                await copyToClipboard(text);
                showMessage('success', 'Wishlist copied.');
            }
        } catch {
            showMessage('error', 'Could not share wishlist.');
        }
    };

    const handleMoveToCart = (product) => {
        addToCart(product);
        removeFromWishlist(product.id);
        showMessage('success', 'Moved to cart.');
    };

    if (!wishlist.length) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-6 animate-fade-in-up">
                <div className="w-24 h-24 rounded-full bg-brand-100 flex items-center justify-center animate-float">
                    <Heart className="w-12 h-12 text-brand-400" />
                </div>
                <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">Your wishlist is empty</h2>
                <p className="text-neutral-500 max-w-md">
                    Save your favorite pieces here so you can find them quickly later.
                </p>
                <Link to="/shop" className="btn-primary inline-flex items-center gap-2">
                    <span>Browse Collection</span>
                    <ArrowRight className="w-5 h-5" />
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-neutral-900 dark:text-white animate-fade-in-down">Wishlist</h1>
                    <p className="text-neutral-500">{wishlist.length} saved items</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleShareWishlist}
                        className="text-sm text-neutral-600 hover:text-brand-500 flex items-center gap-1"
                    >
                        <Share2 className="w-4 h-4" />
                        Share
                    </button>
                    <button
                        onClick={clearWishlist}
                        className="text-sm text-neutral-500 hover:text-brand-500"
                    >
                        Clear wishlist
                    </button>
                </div>
            </div>

            {message && (
                <div className={`rounded-xl px-4 py-3 text-sm ${message.type === 'error'
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : 'bg-green-50 text-green-600 border border-green-200'
                    }`}>
                    {message.text}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {wishlist.map((product) => (
                    <div key={product.id} className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-100 overflow-hidden shadow-sm">
                        <Link to={`/product/${product.id}`} className="block relative aspect-[3/4] bg-neutral-100">
                            <img
                                src={assetUrl(product.image || '/placeholder.svg')}
                                alt={product.name}
                                className="w-full h-full object-cover"
                            />
                        </Link>
                        <div className="p-4 space-y-2">
                            <h3 className="font-bold text-lg text-neutral-900 dark:text-white line-clamp-1">{product.name}</h3>
                            <p className="text-neutral-500 text-sm line-clamp-2">
                                {product.description || 'Beautifully crafted piece from our collection.'}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                                <span className="text-lg font-bold gradient-primary-text">
                                    {product.price.toLocaleString()} EGP
                                </span>
                                <span className="text-xs text-neutral-400 capitalize">{product.category}</span>
                            </div>
                            <div className="flex items-center gap-2 pt-2">
                                <button
                                    onClick={() => handleMoveToCart(product)}
                                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800"
                                >
                                    <ShoppingBag className="w-4 h-4" />
                                    Move to Cart
                                </button>
                                <button
                                    onClick={() => handleShareProduct(product)}
                                    className="p-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-brand-500 hover:text-brand-500"
                                    title="Share"
                                >
                                    <Share2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => removeFromWishlist(product.id)}
                                    className="p-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-red-500 hover:text-red-500"
                                    title="Remove"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Favorites;
