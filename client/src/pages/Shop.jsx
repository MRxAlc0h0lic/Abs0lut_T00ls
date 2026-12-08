import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Grid3X3, List, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingSpinner';
import ProductImage from '../components/ProductImage';
import { useProductUpdated, replaceProduct } from '../lib/productEvents';
import { apiFetch } from '../lib/api';

const Shop = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    const [searchParams] = useSearchParams();

    // Filters (initialised from the URL, e.g. /shop?category=multi-tools)
    const [category, setCategory] = useState(searchParams.get('category') || 'all');
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [sort, setSort] = useState(
        ['newest', 'price-low', 'price-high'].includes(searchParams.get('sort')) ? searchParams.get('sort') : 'newest'
    );
    const [viewMode, setViewMode] = useState('grid'); // grid or list

    useProductUpdated((updated) => setProducts((prev) => replaceProduct(prev, updated)));

    useEffect(() => {
        fetchCategories();
        fetchProducts();

        const handleProductsUpdated = () => fetchProducts();
        window.addEventListener('products-updated', handleProductsUpdated);
        return () => window.removeEventListener('products-updated', handleProductsUpdated);
    }, []);

    useEffect(() => {
        setCategory(searchParams.get('category') || 'all');
        const urlSort = searchParams.get('sort');
        setSort(['newest', 'price-low', 'price-high'].includes(urlSort) ? urlSort : 'newest');
    }, [searchParams]);

    useEffect(() => {
        fetchProducts();
    }, [category, sort]);

    const fetchCategories = async () => {
        try {
            const res = await apiFetch('/api/categories');
            const data = await res.json();
            const names = Array.isArray(data) ? data.map(cat => cat.name) : [];
            setCategories(['all', ...names]);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const query = new URLSearchParams({
                category,
                search,
                sort
            }).toString();
            const res = await apiFetch(`/api/products?${query}`);
            const data = await res.json();
            setProducts(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchProducts();
    };

    const clearFilters = () => {
        setCategory('all');
        setSearch('');
        setSort('newest');
    };

    const hasActiveFilters = category !== 'all' || search || sort !== 'newest';

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="text-center space-y-2">
                <h1 className="text-4xl font-bold text-neutral-900 dark:text-white animate-fade-in-down">
                    Hardware Catalog
                </h1>
                <p className="text-neutral-500 animate-fade-in-down" style={{ animationDelay: '0.1s' }}>
                    {products.length} tools in stock & ready to ship
                </p>
            </div>

            {/* Filters Section */}
            <div className="glass rounded-2xl p-4 space-y-4 animate-fade-in-up">
                {/* Top Row - Search and Sort */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    {/* Search */}
                    <form onSubmit={handleSearch} className="relative w-full md:w-80">
                        <input
                            type="text"
                            placeholder="Search tools, tags, modules..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                        {search && (
                            <button
                                type="button"
                                onClick={() => { setSearch(''); fetchProducts(); }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-neutral-100"
                            >
                                <X className="w-4 h-4 text-neutral-400" />
                            </button>
                        )}
                    </form>

                    {/* Right Controls */}
                    <div className="flex items-center gap-3 w-full md:w-auto">
                        {/* Sort Dropdown */}
                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                            className="flex-1 md:flex-none px-4 py-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 focus:outline-none focus:border-brand-500 cursor-pointer"
                        >
                            <option value="newest">Newest First</option>
                            <option value="price-low">Price: Low → High</option>
                            <option value="price-high">Price: High → Low</option>
                        </select>

                        {/* View Toggle */}
                        <div className="hidden sm:flex items-center rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 p-1">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 rounded-lg transition ${viewMode === 'grid' ? 'bg-brand-500 text-white' : 'text-neutral-400 hover:text-neutral-600'
                                    }`}
                            >
                                <Grid3X3 className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-2 rounded-lg transition ${viewMode === 'list' ? 'bg-brand-500 text-white' : 'text-neutral-400 hover:text-neutral-600'
                                    }`}
                            >
                                <List className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Category Pills */}
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setCategory(cat)}
                            className={`px-5 py-2 rounded-full whitespace-nowrap font-medium transition-all ${category === cat
                                ? 'bg-neutral-900 text-white shadow-lg shadow-neutral-900/20'
                                : 'bg-white dark:bg-neutral-900 text-neutral-600 border border-neutral-200 hover:border-neutral-900'
                                }`}
                        >
                            {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Active Filters */}
                {hasActiveFilters && (
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm text-neutral-500">Active filters:</span>
                        {category !== 'all' && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-100 text-brand-600 text-sm">
                                {category}
                                <button onClick={() => setCategory('all')}>
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {search && (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-100 text-brand-600 text-sm">
                                "{search}"
                                <button onClick={() => { setSearch(''); fetchProducts(); }}>
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        <button
                            onClick={clearFilters}
                            className="text-sm text-neutral-500 hover:text-brand-500"
                        >
                            Clear all
                        </button>
                    </div>
                )}
            </div>

            {/* Products Grid/List */}
            {loading ? (
                <ProductGridSkeleton count={8} />
            ) : products.length > 0 ? (
                <div className={
                    viewMode === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8'
                        : 'space-y-4'
                }>
                    {products.map((product, index) => (
                        viewMode === 'grid' ? (
                            <ProductCard key={product.id} product={product} index={index} />
                        ) : (
                            <ListProductCard key={product.id} product={product} />
                        )
                    ))}
                </div>
            ) : (
                <EmptyState onClear={clearFilters} />
            )}
        </div>
    );
};

// List view product card
const ListProductCard = ({ product }) => {
    return (
        <Link
            to={`/product/${product.id}`}
            className="flex gap-6 p-4 rounded-2xl glass card-hover animate-fade-in-up"
        >
            <div className="w-32 h-32 rounded-xl overflow-hidden flex-shrink-0 image-zoom">
                <ProductImage src={product.image} alt={`${product.name} product photo`} className="w-full h-full" />
            </div>
            <div className="flex-1 flex flex-col justify-center">
                <span className="text-xs font-medium text-brand-500 uppercase tracking-wide">
                    {product.category}
                </span>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white mt-1">{product.name}</h3>
                <p className="text-sm text-neutral-500 line-clamp-2 mt-1">{product.description}</p>
                <p className="text-xl font-bold gradient-primary-text mt-2">
                    {Number(product.price).toLocaleString()} EGP
                </p>
            </div>
        </Link>
    );
};

// Empty state component
const EmptyState = ({ onClear }) => (
    <div className="text-center py-20 space-y-4">
        <div className="text-5xl font-mono-tech text-brand-400">404_</div>
        <h3 className="text-2xl font-bold text-neutral-900 dark:text-white">No matching tools found</h3>
        <p className="text-neutral-500">Try adjusting your search or filters</p>
        <button
            onClick={onClear}
            className="btn-primary inline-flex items-center gap-2"
        >
            Clear Filters
        </button>
    </div>
);

export default Shop;
