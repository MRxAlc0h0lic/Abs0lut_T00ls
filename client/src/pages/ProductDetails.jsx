import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, ArrowLeft, Minus, Plus, Share2, Check, Star, Truck, Shield, RefreshCw, Trash2, Pencil } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/LoadingSpinner';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import EditProductModal from '../components/EditProductModal';
import { useProductUpdated, replaceProduct } from '../lib/productEvents';
import { apiFetch } from '../lib/api';

const ProductDetails = () => {
    const { id } = useParams();
    const { addToCart } = useCart();
    const { toggleWishlist, isInWishlist } = useWishlist();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [product, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [isAdded, setIsAdded] = useState(false);
    const [activeTab, setActiveTab] = useState('description');
    const [isEditing, setIsEditing] = useState(false);
    const [ratingHover, setRatingHover] = useState(0);
    const [userRating, setUserRating] = useState(0);
    const [ratingMessage, setRatingMessage] = useState(null);
    const [ratingSubmitting, setRatingSubmitting] = useState(false);
    const [adminDeleteMessage, setAdminDeleteMessage] = useState(null);
    const [adminDeleting, setAdminDeleting] = useState(false);

    const fetchProduct = useCallback(async () => {
        setLoading(true);
        setUserRating(0);
        setRatingHover(0);
        setRatingMessage(null);
        try {
            const res = await apiFetch(`/api/products/${id}`);
            if (!res.ok) {
                setProduct(null);
                setRelatedProducts([]);
                return;
            }
            const found = await res.json();
            setProduct(found);

            const relatedRes = await apiFetch(`/api/products?category=${encodeURIComponent(found.category)}&sort=newest`);
            const relatedData = await relatedRes.json();
            const related = Array.isArray(relatedData)
                ? relatedData.filter(p => p.id !== found.id).slice(0, 4)
                : [];
            setRelatedProducts(related);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchProduct();
        window.scrollTo(0, 0);
    }, [fetchProduct]);

    // Reflect in-place edits immediately (no refetch / reload needed)
    useProductUpdated((updated) => {
        setProduct((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
        setRelatedProducts((prev) => replaceProduct(prev, updated));
    });

    const handleRate = async (value) => {
        if (!user?.token) {
            setRatingMessage({ type: 'error', text: 'Please sign in to rate this product.' });
            return;
        }
        if (ratingSubmitting) return;
        setRatingSubmitting(true);
        setRatingMessage(null);
        try {
            const res = await apiFetch(`/api/products/${id}/rating`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ rating: value })
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Unable to save rating');
            }
            setUserRating(value);
            setProduct(prev => (prev ? { ...prev, rating: data.rating, rating_count: data.rating_count } : prev));
            setRatingMessage({ type: 'success', text: 'Thanks for rating this product!' });
        } catch (err) {
            setRatingMessage({ type: 'error', text: err.message });
        } finally {
            setRatingSubmitting(false);
        }
    };

    const handleAddToCart = () => {
        if (!product || Number(product.stock ?? 0) <= 0) return;
        for (let i = 0; i < Math.min(quantity, product.stock); i++) {
            addToCart(product);
        }
        setIsAdded(true);
        setTimeout(() => setIsAdded(false), 2000);
    };

    const handleAdminDelete = async () => {
        if (!user?.token || user.role !== 'admin') return;
        if (!confirm('Delete this product?')) return;
        setAdminDeleting(true);
        setAdminDeleteMessage(null);
        try {
            const res = await apiFetch(`/api/products/${product.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete product');
            }
            window.dispatchEvent(new Event('products-updated'));
            navigate('/shop');
        } catch (err) {
            setAdminDeleteMessage({ type: 'error', text: err.message });
        } finally {
            setAdminDeleting(false);
        }
    };

    const features = [
        { icon: Truck, label: 'Free Shipping 500+ EGP' },
        { icon: Shield, label: 'Secure Payment' },
        { icon: RefreshCw, label: 'Warranty Support' },
    ];

    if (loading) return <PageLoader />;

    if (!product) {
        return (
            <div className="text-center py-20 space-y-4">
                <h2 className="text-2xl font-bold">Product not found</h2>
                <Link to="/shop" className="btn-primary inline-block">
                    Back to Shop
                </Link>
            </div>
        );
    }

    const isWishlisted = isInWishlist(product.id);
    const stock = Number(product.stock ?? 0);
    const outOfStock = stock <= 0;
    const specEntries = product.specs && typeof product.specs === 'object' ? Object.entries(product.specs) : [];
    const isRestricted = String(product.category || '').includes('jamming');
    const ratingCount = Number(product.rating_count || 0);
    const averageRating = Number(product.rating || 0);
    const displayRating = ratingCount ? averageRating : 0;

    return (
        <div className="space-y-16">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-neutral-500">
                <Link to="/shop" className="hover:text-brand-500 transition flex items-center gap-1">
                    <ArrowLeft className="w-4 h-4" />
                    Shop
                </Link>
                <span>/</span>
                <span className="capitalize">{product.category}</span>
                <span>/</span>
                <span className="text-neutral-900 dark:text-white">{product.name}</span>
            </div>

            {/* Main Product Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Image Section */}
                <div className="space-y-4">
                    <div className="relative aspect-[3/4] rounded-3xl overflow-hidden bg-neutral-100">
                        <ProductImage src={product.image} alt={`${product.name} product photo`} className="absolute inset-0" loading="eager" />

                        {/* Category Badge */}
                        <div className="absolute top-4 left-4">
                            <span className="px-4 py-2 rounded-full bg-white dark:bg-neutral-900/90 backdrop-blur-sm text-sm font-medium text-neutral-600">
                                {product.category}
                            </span>
                        </div>

                        {/* Action Buttons */}
                        <div className="absolute top-4 right-4 flex flex-col gap-2">
                            <button
                                onClick={() => toggleWishlist(product)}
                                className={`p-3 rounded-full backdrop-blur-sm transition ${isWishlisted
                                        ? 'bg-brand-500 text-white'
                                        : 'bg-white dark:bg-neutral-900/90 text-neutral-600 hover:text-brand-500 hover:bg-white dark:bg-neutral-900'
                                    }`}
                                aria-pressed={isWishlisted}
                                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                            >
                                <Heart className="w-5 h-5" fill={isWishlisted ? 'currentColor' : 'none'} />
                            </button>
                            <button className="p-3 rounded-full bg-white dark:bg-neutral-900/90 backdrop-blur-sm text-neutral-600 hover:text-brand-500 hover:bg-white dark:bg-neutral-900 transition">
                                <Share2 className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Product Info */}
                <div className="space-y-6 lg:py-8">
                    {user?.role === 'admin' && (
                        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-brand-400/30 bg-brand-50 px-4 py-3">
                            <span className="terminal-label mr-auto">admin</span>
                            <button
                                type="button"
                                onClick={() => setIsEditing(true)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold btn-brand !py-2 !px-4"
                            >
                                <Pencil className="w-4 h-4" /> Edit product
                            </button>
                            <button
                                type="button"
                                onClick={handleAdminDelete}
                                disabled={adminDeleting}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60"
                            >
                                <Trash2 className="w-4 h-4" /> {adminDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                            {adminDeleteMessage && (
                                <p role="alert" className="w-full text-sm text-red-500">{adminDeleteMessage.text}</p>
                            )}
                        </div>
                    )}

                    {/* Rating */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <div className="flex">
                                {[...Array(5)].map((_, i) => (
                                    <Star
                                        key={i}
                                        className={`w-4 h-4 ${i < Math.floor(displayRating)
                                                ? 'text-brand-400 fill-brand-400'
                                                : 'text-neutral-300'
                                            }`}
                                    />
                                ))}
                            </div>
                            <span className="text-sm text-neutral-500">
                                {displayRating ? displayRating.toFixed(1) : '0.0'} {ratingCount ? `(${ratingCount} ratings)` : 'No ratings yet'}
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="text-sm text-neutral-500">Your rating:</span>
                            <div className="flex items-center">
                                {[1, 2, 3, 4, 5].map((value) => {
                                    const active = value <= (ratingHover || userRating);
                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            onMouseEnter={() => setRatingHover(value)}
                                            onMouseLeave={() => setRatingHover(0)}
                                            onClick={() => handleRate(value)}
                                            disabled={ratingSubmitting}
                                            className="p-1"
                                            aria-label={`Rate ${value} star`}
                                        >
                                            <Star className={`w-5 h-5 ${active ? 'text-brand-400 fill-brand-400' : 'text-neutral-300'}`} />
                                        </button>
                                    );
                                })}
                            </div>
                            {userRating ? (
                                <span className="text-xs text-neutral-500">{userRating}/5</span>
                            ) : null}
                        </div>

                        {ratingMessage && (
                            <div className={`text-sm ${ratingMessage.type === 'error' ? 'text-red-500' : 'text-green-600'}`}>
                                {ratingMessage.text}
                            </div>
                        )}
                    </div>

                    {/* Title & Price */}
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 dark:text-white animate-fade-in-up">
                            {product.name}
                        </h1>
                        <p className="text-4xl font-bold gradient-primary-text mt-4 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                            {Number(product.price).toLocaleString()} EGP
                        </p>
                    </div>

                    {/* Tags */}
                    {product.tags && product.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                            {product.tags.map((tag, i) => (
                                <span
                                    key={i}
                                    className="px-3 py-1 rounded-full bg-brand-50 text-brand-600 text-sm font-medium"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Description */}
                    <p className="text-neutral-600 leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                        {product.description || 'Quality cybersecurity hardware from Abs0lut T00ls, built for learning, research and authorized security testing.'}
                    </p>

                    {/* Stock */}
                    <p className={`font-mono-tech text-sm ${outOfStock ? 'text-red-500' : stock <= 5 ? 'text-amber-500' : 'text-green-500'}`}>
                        {outOfStock ? '[ out of stock ]' : stock <= 5 ? `[ only ${stock} left ]` : `[ in stock: ${stock} ]`}
                    </p>

                    {isRestricted && (
                        <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-neutral-600">
                            <span className="font-semibold text-amber-500">Compliance notice:</span> RF interference hardware is for
                            authorized, shielded-lab testing and education only. Using it on public networks or devices you do not own is
                            illegal in most countries, including Egypt.
                        </div>
                    )}

                    {/* Quantity Selector */}
                    <div className="flex items-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                        <span className="text-sm font-medium text-neutral-500">Quantity:</span>
                        <div className="flex items-center rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900">
                            <button
                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                className="p-3 text-neutral-600 hover:text-brand-500 transition"
                            >
                                <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-12 text-center font-bold text-lg">
                                {quantity}
                            </span>
                            <button
                                onClick={() => setQuantity(Math.min(quantity + 1, Math.max(stock, 1)))}
                                className="p-3 text-neutral-600 hover:text-brand-500 transition"
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Add to Cart Button */}
                    <div className="flex gap-4 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
                        <button
                            onClick={handleAddToCart}
                            disabled={isAdded || outOfStock}
                            className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-lg transition-all duration-300 ${isAdded
                                    ? 'bg-green-500 text-white'
                                    : 'btn-brand hover:shadow-xl hover:shadow-brand-500/20'
                                }`}
                        >
                            {outOfStock ? (
                                <>Out of Stock</>
                            ) : isAdded ? (
                                <>
                                    <Check className="w-6 h-6 animate-bounce-in" />
                                    Added to Cart!
                                </>
                            ) : (
                                <>
                                    <ShoppingCart className="w-6 h-6" />
                                    Add to Cart
                                </>
                            )}
                        </button>
                        <button
                            onClick={() => toggleWishlist(product)}
                            className={`p-4 rounded-2xl border-2 transition ${isWishlisted
                                    ? 'border-brand-500 text-brand-500 bg-brand-50'
                                    : 'border-neutral-200 text-neutral-600 hover:border-brand-500 hover:text-brand-500'
                                }`}
                            aria-pressed={isWishlisted}
                        >
                            <Heart className="w-6 h-6" fill={isWishlisted ? 'currentColor' : 'none'} />
                        </button>
                    </div>

                    {/* Features */}
                    <div className="grid grid-cols-3 gap-4 pt-6 border-t border-neutral-100">
                        {features.map((feature, i) => (
                            <div key={i} className="text-center">
                                <feature.icon className="w-6 h-6 mx-auto text-brand-500 mb-2" />
                                <span className="text-xs text-neutral-500">{feature.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Tabs Section */}
            <div className="glass rounded-2xl overflow-hidden">
                {/* Tab Headers */}
                <div className="flex border-b border-neutral-100">
                    {['description', 'specs & details', 'reviews'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 py-4 font-medium capitalize transition ${activeTab === tab
                                    ? 'text-brand-500 border-b-2 border-brand-500 bg-brand-50/50'
                                    : 'text-neutral-500 hover:text-neutral-900 dark:text-white'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="p-6">
                    {activeTab === 'description' && (
                        <div className="max-w-none text-neutral-600 space-y-3">
                            <p>{product.description || 'Quality cybersecurity hardware from Abs0lut T00ls, built for learning, research and authorized security testing.'}</p>
                            <h4 className="text-neutral-900 dark:text-white mt-4 font-semibold">Why Abs0lut T00ls:</h4>
                            <ul className="mt-2 list-disc pl-5 space-y-1">
                                <li>Authentic hardware, tested before shipping</li>
                                <li>Ideal for university labs, CTF practice and home research</li>
                                <li>Local support and delivery across Egypt</li>
                            </ul>
                        </div>
                    )}
                    {activeTab === 'specs & details' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl bg-neutral-50">
                                    <span className="text-sm text-neutral-500">Category</span>
                                    <p className="font-medium capitalize">{product.category}</p>
                                </div>
                                <div className="p-4 rounded-xl bg-neutral-50">
                                    <span className="text-sm text-neutral-500">Product ID</span>
                                    <p className="font-medium">#{product.id}</p>
                                </div>
                                <div className="p-4 rounded-xl bg-neutral-50">
                                    <span className="text-sm text-neutral-500">Availability</span>
                                    <p className="font-medium">{outOfStock ? 'Out of stock' : `${stock} units in stock`}</p>
                                </div>
                            </div>
                            {specEntries.length > 0 && (
                                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                                    <div className="px-4 py-2 terminal-label bg-neutral-50">specifications</div>
                                    <dl className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                        {specEntries.map(([label, value]) => (
                                            <div key={label} className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                                                <dt className="text-neutral-500">{label}</dt>
                                                <dd className="col-span-2 text-neutral-900 font-medium">{String(value)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </div>
                            )}
                        </div>
                    )}
                    {activeTab === 'reviews' && (
                        <div className="text-center py-8 text-neutral-500">
                            <p>No reviews yet. Be the first to review this product!</p>
                        </div>
                    )}
                </div>
            </div>

            {isEditing && (
                <EditProductModal product={product} onClose={() => setIsEditing(false)} />
            )}

            {/* Related Products */}
            {relatedProducts.length > 0 && (
                <section>
                    <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-8">
                        You May Also Like
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        {relatedProducts.map((p, i) => (
                            <ProductCard key={p.id} product={p} index={i} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default ProductDetails;
