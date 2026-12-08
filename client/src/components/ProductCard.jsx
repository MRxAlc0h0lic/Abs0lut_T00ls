import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Heart, Eye, Trash2, Pencil } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useProductUpdated } from '../lib/productEvents';
import ProductImage from './ProductImage';
import EditProductModal from './EditProductModal';
import { apiFetch } from '../lib/api';

const ProductCard = ({ product: productProp, index = 0 }) => {
    // Latest in-place edit of this product (if any) wins over the list data we were given.
    const [edited, setEdited] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    useProductUpdated((updated) => {
        if (updated.id === productProp.id) setEdited(updated);
    });
    const product = edited ? { ...productProp, ...edited } : productProp;

    const { addToCart } = useCart();
    const { toggleWishlist, isInWishlist } = useWishlist();
    const { user } = useAuth();
    const [isHovered, setIsHovered] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState(null);
    const [isDeleted, setIsDeleted] = useState(false);
    const isWishlisted = isInWishlist(product.id);
    const outOfStock = Number(product.stock ?? 1) <= 0;
    const lowStock = !outOfStock && Number(product.stock) > 0 && Number(product.stock) <= 5;

    const handleAddToCart = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (outOfStock) return;
        setIsAdding(true);
        addToCart(product);
        setTimeout(() => setIsAdding(false), 500);
    };

    const handleDelete = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user?.token || user.role !== 'admin') {
            setDeleteError('Admin access required.');
            return;
        }
        if (!confirm('Delete this product?')) return;
        setIsDeleting(true);
        setDeleteError(null);
        try {
            const res = await apiFetch(`/api/products/${product.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete product');
            }
            setIsDeleted(true);
            window.dispatchEvent(new Event('products-updated'));
        } catch (err) {
            setDeleteError(err.message);
        } finally {
            setIsDeleting(false);
        }
    };

    if (isDeleted) return null;

    return (
        <div
            className="group opacity-0 animate-fade-in-up"
            style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'forwards' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Image container */}
            <div className="relative overflow-hidden rounded-2xl aspect-[3/4] mb-4 bg-neutral-100 dark:bg-neutral-800 card-hover">
                <ProductImage
                    src={product.image}
                    alt={`${product.name} product photo`}
                    className="absolute inset-0"
                    imgClassName={`transition-transform duration-700 ${isHovered ? 'scale-110' : 'scale-100'}`}
                />

                <div className={`absolute inset-0 bg-gradient-to-t from-neutral-900/60 via-transparent to-transparent transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />

                {/* Quick actions */}
                <div className={`absolute bottom-4 left-4 right-4 flex items-center gap-2 transition-all duration-300 ${isHovered ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
                    <button
                        onClick={handleAddToCart}
                        disabled={outOfStock}
                        className={`flex-1 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all duration-300 ${isAdding
                            ? 'bg-green-500 text-white scale-95'
                            : 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white hover:bg-brand-500 hover:text-white'
                            }`}
                    >
                        <ShoppingCart className={`w-4 h-4 ${isAdding ? 'animate-bounce-in' : ''}`} />
                        <span className="text-sm">{outOfStock ? 'Out of stock' : isAdding ? 'Added!' : 'Add to Cart'}</span>
                    </button>

                    <Link
                        to={`/product/${product.id}`}
                        className="p-3 rounded-xl bg-white dark:bg-neutral-900/90 text-neutral-900 dark:text-white hover:bg-neutral-900 hover:text-white transition-colors"
                    >
                        <Eye className="w-4 h-4" />
                    </Link>

                    <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(product); }}
                        className={`p-3 rounded-xl transition-colors ${isWishlisted
                            ? 'bg-brand-500 text-white'
                            : 'bg-white dark:bg-neutral-900/90 text-neutral-900 dark:text-white hover:bg-brand-500 hover:text-white'
                            }`}
                    >
                        <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
                    </button>
                </div>

                {(outOfStock || lowStock) && (
                    <div className="absolute top-3 right-3">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full font-mono-tech ${outOfStock ? 'bg-red-500/90 text-white' : 'bg-amber-400/90 text-neutral-950'}`}>
                            {outOfStock ? 'Out of stock' : `Only ${product.stock} left`}
                        </span>
                    </div>
                )}

                <div className={`absolute top-3 left-3 ${outOfStock || lowStock ? 'max-w-[calc(100%-9rem)]' : 'max-w-[calc(100%-1.5rem)]'}`}>
                    <span title={product.category} className="block truncate px-3 py-1 text-xs font-medium rounded-full bg-white dark:bg-neutral-900/90 text-neutral-600 dark:text-neutral-300 backdrop-blur-sm">
                        {product.category}
                    </span>
                </div>
            </div>

            {/* Product info */}
            <Link to={`/product/${product.id}`} className="block space-y-2">
                <h3 className="font-bold text-lg text-neutral-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">
                    {product.name}
                </h3>

                {product.description && (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2">
                        {product.description}
                    </p>
                )}

                <div className="flex items-center justify-between pt-1">
                    <p className="text-xl font-bold text-neutral-900 dark:text-white">
                        {Number(product.price).toLocaleString()} EGP
                    </p>

                    {Number(product.rating) > 0 && (
                        <div className="flex items-center gap-1">
                            <span className="text-amber-400">★</span>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">{product.rating}</span>
                        </div>
                    )}
                </div>
            </Link>

            {user?.role === 'admin' && (
                <div className="pt-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsEditing(true); }}
                            className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold border border-brand-400/40 text-brand-500 hover:bg-brand-50 transition"
                        >
                            <Pencil className="w-4 h-4" />
                            Edit
                        </button>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-60"
                        >
                            <Trash2 className="w-4 h-4" />
                            {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                    </div>
                    {deleteError && <p role="alert" className="text-xs text-red-500">{deleteError}</p>}
                </div>
            )}

            {isEditing && <EditProductModal product={product} onClose={() => setIsEditing(false)} />}
        </div>
    );
};

export default ProductCard;