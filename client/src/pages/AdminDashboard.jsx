import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, Package, ShoppingCart, TrendingUp, X, Pencil, Save, ImagePlus, XCircle, Trash2 } from 'lucide-react';
import AdminMessages from './AdminMessages';

const AdminDashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [newProduct, setNewProduct] = useState({
        name: '', price: '', category: '', image: '', description: '', tags: '', stock: '', specs: ''
    });
    const [editingId, setEditingId] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [message, setMessage] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [categories, setCategories] = useState([]);
    const [newCategory, setNewCategory] = useState({ name: '', image: '' });
    const [isCategorySubmitting, setIsCategorySubmitting] = useState(false);
    const [categoryImageFile, setCategoryImageFile] = useState(null);
    const [categoryImagePreview, setCategoryImagePreview] = useState('');
    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [userMessage, setUserMessage] = useState(null);
    const [socialLinks, setSocialLinks] = useState({ facebook: '', instagram: '', twitter: '' });
    const [socialLoading, setSocialLoading] = useState(false);
    const [socialMessage, setSocialMessage] = useState(null);

    const fetchStats = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/stats', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            if (!res.ok) throw new Error('Failed to load stats');
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error(err);
        }
    }, [user?.token]);

    const fetchUsers = useCallback(async () => {
        if (!user?.token) return;
        setUsersLoading(true);
        try {
            const res = await fetch('/api/admin/users', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            setUsers(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
        } finally {
            setUsersLoading(false);
        }
    }, [user?.token]);

    const fetchSocialLinks = useCallback(async () => {
        if (!user?.token) return;
        setSocialLoading(true);
        try {
            const res = await fetch('/api/admin/social-links', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            setSocialLinks({
                facebook: data.facebook || '',
                instagram: data.instagram || '',
                twitter: data.twitter || ''
            });
        } catch (err) {
            console.error(err);
        } finally {
            setSocialLoading(false);
        }
    }, [user?.token]);

    const fetchCategories = useCallback(async () => {
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            setCategories(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
        }
    }, []);

    useEffect(() => {
        if (user?.token) fetchStats();
    }, [user?.token, fetchStats]);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    useEffect(() => {
        fetchSocialLinks();
    }, [fetchSocialLinks]);

    useEffect(() => {
        if (!imageFile) {
            setImagePreview(newProduct.image || '');
        }
    }, [newProduct.image, imageFile]);

    useEffect(() => {
        if (!categoryImageFile) {
            setCategoryImagePreview(newCategory.image || '');
        }
    }, [newCategory.image, categoryImageFile]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const resetForm = () => {
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setNewProduct({ name: '', price: '', category: '', image: '', description: '', tags: '', stock: '', specs: '' });
        setImageFile(null);
        setImagePreview('');
        setEditingId(null);
    };

    const handleEditProduct = (product) => {
        setEditingId(product.id);
        setNewProduct({
            name: product.name || '',
            price: product.price || '',
            category: product.category || '',
            image: product.image || '',
            description: product.description || '',
            tags: Array.isArray(product.tags) ? product.tags.join(', ') : '',
            stock: product.stock ?? 0,
            specs: product.specs && typeof product.specs === 'object'
                ? Object.entries(product.specs).map(([k, v]) => `${k}: ${v}`).join('\n')
                : ''
        });
        setImageFile(null);
        setImagePreview(product.image || '');
    };

    const handleImageChange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
            setImageFile(null);
            setImagePreview(newProduct.image || '');
            return;
        }
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handleCategoryImageChange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
            setCategoryImageFile(null);
            setCategoryImagePreview(newCategory.image || '');
            return;
        }
        if (categoryImagePreview && categoryImagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(categoryImagePreview);
        }
        setCategoryImageFile(file);
        setCategoryImagePreview(URL.createObjectURL(file));
    };

    const handleSaveProduct = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setMessage(null);
        try {
            const tags = newProduct.tags
                .split(',')
                .map(t => t.trim())
                .filter(Boolean);

            const endpoint = editingId ? `/api/products/${editingId}` : '/api/products';
            const method = editingId ? 'PATCH' : 'POST';

            let res;
            if (imageFile) {
                const formData = new FormData();
                formData.append('name', newProduct.name);
                formData.append('price', newProduct.price);
                formData.append('category', newProduct.category);
                if (newProduct.description) formData.append('description', newProduct.description);
                if (tags.length) formData.append('tags', JSON.stringify(tags));
                if (newProduct.stock !== '') formData.append('stock', newProduct.stock);
                if (newProduct.specs.trim()) formData.append('specs', newProduct.specs);
                formData.append('image', imageFile);
                res = await fetch(endpoint, {
                    method,
                    headers: { 'Authorization': `Bearer ${user.token}` },
                    body: formData
                });
            } else {
                const payload = {
                    name: newProduct.name,
                    price: newProduct.price,
                    category: newProduct.category,
                    description: newProduct.description,
                    ...(newProduct.stock !== '' ? { stock: newProduct.stock } : {}),
                    ...(newProduct.specs.trim() ? { specs: newProduct.specs } : {}),
                    ...(tags.length ? { tags } : {})
                };
                if (newProduct.image) payload.image = newProduct.image;

                res = await fetch(endpoint, {
                    method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${user.token}`
                    },
                    body: JSON.stringify(payload)
                });
            }

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to save product');
            }

            setMessage({ type: 'success', text: editingId ? 'Product updated successfully.' : 'Product added successfully.' });
            resetForm();
            fetchStats();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: err.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        setMessage(null);
        const name = newCategory.name.trim();
        if (!name) {
            setMessage({ type: 'error', text: 'Category name is required.' });
            return;
        }
        setIsCategorySubmitting(true);
        try {
            let res;
            if (categoryImageFile) {
                const formData = new FormData();
                formData.append('name', name);
                formData.append('image', categoryImageFile);
                res = await fetch('/api/categories', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${user.token}` },
                    body: formData
                });
            } else {
                res = await fetch('/api/categories', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${user.token}`
                    },
                    body: JSON.stringify({ name, image: newCategory.image.trim() })
                });
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to add category');
            }
            setNewCategory({ name: '', image: '' });
            if (categoryImagePreview && categoryImagePreview.startsWith('blob:')) {
                URL.revokeObjectURL(categoryImagePreview);
            }
            setCategoryImageFile(null);
            setCategoryImagePreview('');
            setMessage({ type: 'success', text: 'Category added.' });
            fetchCategories();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: err.message });
        } finally {
            setIsCategorySubmitting(false);
        }
    };

    const handleDeleteCategory = async (id) => {
        if (!confirm('Delete this category?')) return;
        try {
            const res = await fetch(`/api/categories/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete category');
            }
            setMessage({ type: 'success', text: 'Category deleted.' });
            fetchCategories();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: err.message });
        }
    };

    const handleDeleteUser = async (id) => {
        if (!confirm('Delete this user account?')) return;
        setUserMessage(null);
        try {
            const res = await fetch(`/api/admin/users/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete user');
            }
            setUserMessage({ type: 'success', text: 'User deleted.' });
            fetchUsers();
            fetchStats();
        } catch (err) {
            console.error(err);
            setUserMessage({ type: 'error', text: err.message });
        }
    };

    const handleUpdateUserRole = async (id, role) => {
        setUserMessage(null);
        try {
            const res = await fetch(`/api/admin/users/${id}/role`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ role })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to update role');
            }
            setUserMessage({ type: 'success', text: 'User role updated.' });
            fetchUsers();
        } catch (err) {
            console.error(err);
            setUserMessage({ type: 'error', text: err.message });
        }
    };

    const handleSaveSocialLinks = async (e) => {
        e.preventDefault();
        setSocialMessage(null);
        setSocialLoading(true);
        try {
            const res = await fetch('/api/admin/social-links', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify(socialLinks)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to update social links');
            }
            setSocialMessage({ type: 'success', text: 'Social links updated.' });
            window.dispatchEvent(new Event('social-links-updated'));
        } catch (err) {
            console.error(err);
            setSocialMessage({ type: 'error', text: err.message });
        } finally {
            setSocialLoading(false);
        }
    };

    const handleDeleteProduct = async (id) => {
        if (!confirm('Are you sure you want to delete this product?')) return;
        try {
            const res = await fetch(`/api/products/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to delete product');
            }
            setMessage({ type: 'success', text: 'Product deleted.' });
            fetchStats();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: err.message });
        }
    };

    const handleDeleteAllProducts = async () => {
        if (!confirm('This will permanently delete all products. Continue?')) return;
        try {
            const res = await fetch('/api/products', {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to delete all products');
            }
            setMessage({ type: 'success', text: 'All products deleted.' });
            resetForm();
            fetchStats();
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: err.message });
        }
    };

    const handleUpdateStatus = async (id, status) => {
        try {
            const res = await fetch(`/api/orders/${id}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ status })
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to update order status');
            }
            fetchStats();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteOrder = async (id) => {
        if (!confirm('Are you sure you want to delete this order?')) return;
        try {
            const res = await fetch(`/api/orders/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || 'Failed to delete order');
            }
            fetchStats();
        } catch (err) {
            console.error(err);
        }
    };

    if (!stats) return <div className="text-center py-20 font-mono-tech text-neutral-500">loading dashboard...</div>;

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <p className="terminal-label">abs0lut t00ls</p>
                    <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                </div>
                <button onClick={handleLogout} className="flex items-center text-red-500 font-medium">
                    <LogOut className="w-5 h-5 mr-2" /> Logout
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-full"><ShoppingCart /></div>
                    <div>
                        <p className="text-neutral-500">Total Orders</p>
                        <h3 className="text-2xl font-bold">{stats.totalOrders ?? 0}</h3>
                    </div>
                </div>
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 flex items-center space-x-4">
                    <div className="p-3 bg-green-100 text-green-600 rounded-full"><TrendingUp /></div>
                    <div>
                        <p className="text-neutral-500">Total Revenue</p>
                        <h3 className="text-2xl font-bold">{(stats.totalRevenue ?? 0).toLocaleString()} EGP</h3>
                    </div>
                </div>
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 flex items-center space-x-4">
                    <div className="p-3 bg-purple-100 text-purple-600 rounded-full"><Package /></div>
                    <div>
                        <p className="text-neutral-500">Products</p>
                        <h3 className="text-2xl font-bold">{stats.products?.length ?? 0}</h3>
                    </div>
                </div>
            </div>

            <div className="flex space-x-4 border-b border-neutral-200">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={`pb-2 px-4 transition ${activeTab === 'overview' ? 'border-b-2 border-neutral-900 font-bold' : 'text-neutral-500'}`}
                >
                    Overview & Orders
                </button>
                <button
                    onClick={() => setActiveTab('products')}
                    className={`pb-2 px-4 transition ${activeTab === 'products' ? 'border-b-2 border-neutral-900 font-bold' : 'text-neutral-500'}`}
                >
                    Manage Products
                </button>
                <button
                    onClick={() => setActiveTab('users')}
                    className={`pb-2 px-4 transition ${activeTab === 'users' ? 'border-b-2 border-neutral-900 font-bold' : 'text-neutral-500'}`}
                >
                    Users
                </button>
                <button
                    onClick={() => setActiveTab('settings')}
                    className={`pb-2 px-4 transition ${activeTab === 'settings' ? 'border-b-2 border-neutral-900 font-bold' : 'text-neutral-500'}`}
                >
                    Settings
                </button>
                <button
                    onClick={() => setActiveTab('messages')}
                    className={`pb-2 px-4 transition ${activeTab === 'messages' ? 'border-b-2 border-neutral-900 font-bold' : 'text-neutral-500'}`}
                >
                    Messages
                </button>
            </div>

            {activeTab === 'overview' && (
                <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 overflow-hidden">
                    <div className="p-6 border-b border-neutral-100 font-bold text-lg">Recent Orders</div>
                    {!stats.recentOrders || stats.recentOrders.length === 0 ? (
                        <div className="p-6 text-sm text-neutral-500">No orders yet.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-neutral-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Order</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Customer</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Phone</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Total</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100">
                                    {stats.recentOrders.map((order) => (
                                        <tr key={order.id}>
                                            <td className="px-6 py-4 text-sm font-medium">#{order.id}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-700">{order.customer_name || '-'}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">{order.customer_phone || '-'}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">
                                                {Number(order.total || 0).toLocaleString()} EGP
                                            </td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">
                                                {order.timestamp ? new Date(order.timestamp).toLocaleDateString() : '-'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">
                                                <select
                                                    value={order.status || 'pending'}
                                                    onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                                                    className="border border-neutral-200 rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="pending">pending</option>
                                                    <option value="completed">completed</option>
                                                    <option value="cancelled">cancelled</option>
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 text-sm">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteOrder(order.id)}
                                                    className="text-red-500 hover:bg-red-50 p-2 rounded-full flex items-center gap-1 text-sm"
                                                    title="Delete Order"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'products' && (
                <div className="grid lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100">
                            <h3 className="font-bold text-lg mb-4">Add Category</h3>
                            <form onSubmit={handleAddCategory} className="space-y-3">
                                <input
                                    type="text"
                                    placeholder="Category name"
                                    className="w-full px-4 py-2 border rounded-xl"
                                    value={newCategory.name}
                                    onChange={e => setNewCategory({ ...newCategory, name: e.target.value })}
                                />
                                <input
                                    type="text"
                                    placeholder="Image URL (optional)"
                                    className="w-full px-4 py-2 border rounded-xl"
                                    value={newCategory.image}
                                    onChange={e => setNewCategory({ ...newCategory, image: e.target.value })}
                                />
                                <div className="space-y-2">
                                    <label className="text-xs text-neutral-500">Or upload image</label>
                                    <div className="flex items-center gap-3">
                                        <label className="flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-neutral-300 cursor-pointer text-sm text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition">
                                            <ImagePlus className="w-4 h-4" />
                                            <span>{categoryImageFile ? 'Change image' : 'Choose file'}</span>
                                            <input type="file" accept="image/*" className="hidden" onChange={handleCategoryImageChange} />
                                        </label>
                                        {categoryImagePreview && (
                                            <img src={categoryImagePreview} alt="Category preview" className="w-12 h-12 rounded-lg object-cover border" />
                                        )}
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    disabled={isCategorySubmitting}
                                    className="w-full bg-neutral-900 text-white py-2 rounded-full font-bold disabled:opacity-60"
                                >
                                    {isCategorySubmitting ? 'Adding...' : 'Add Category'}
                                </button>
                            </form>

                            {categories.length > 0 && (
                                <div className="mt-5 space-y-2">
                                    <p className="text-sm text-neutral-500">Existing categories</p>
                                    <div className="space-y-2 max-h-56 overflow-auto pr-1">
                                        {categories.map(cat => (
                                            <div key={cat.id} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-100 px-3 py-2">
                                                <div className="flex items-center gap-2">
                                                    {cat.image ? (
                                                        <img src={cat.image} alt={cat.name} className="w-8 h-8 rounded-lg object-cover" />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-lg bg-neutral-100" />
                                                    )}
                                                    <span className="text-sm font-medium capitalize">{cat.name}</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCategory(cat.id)}
                                                    className="text-xs text-red-500 hover:text-red-600"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 sticky top-24">
                            <h3 className="font-bold text-lg mb-4">{editingId ? 'Edit Product' : 'Add New Product'}</h3>
                            {message && (
                                <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${message.type === 'error'
                                    ? 'bg-red-50 text-red-600 border border-red-200'
                                    : 'bg-green-50 text-green-600 border border-green-200'
                                    }`}>
                                    {message.text}
                                </div>
                            )}
                            <form onSubmit={handleSaveProduct} className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="Name"
                                    required
                                    className="w-full px-4 py-2 border rounded-xl"
                                    value={newProduct.name}
                                    onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Price (EGP)"
                                        required
                                        className="w-full px-4 py-2 border rounded-xl"
                                        value={newProduct.price}
                                        onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="Stock"
                                        className="w-full px-4 py-2 border rounded-xl"
                                        value={newProduct.stock}
                                        onChange={e => setNewProduct({ ...newProduct, stock: e.target.value })}
                                    />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Category"
                                    required
                                    className="w-full px-4 py-2 border rounded-xl"
                                    value={newProduct.category}
                                    onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                                    list="category-list"
                                />
                                <datalist id="category-list">
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.name} />
                                    ))}
                                </datalist>

                                <div className="space-y-2">
                                    <label className="text-xs text-neutral-500">Image URL (optional)</label>
                                    <input
                                        type="text"
                                        placeholder="https://example.com/image.jpg"
                                        className="w-full px-4 py-2 border rounded-xl"
                                        value={newProduct.image}
                                        onChange={e => setNewProduct({ ...newProduct, image: e.target.value })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs text-neutral-500">Or upload image</label>
                                    <div className="flex items-center gap-3">
                                        <label className="flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-neutral-300 cursor-pointer text-sm text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition">
                                            <ImagePlus className="w-4 h-4" />
                                            <span>{imageFile ? 'Change image' : 'Choose file'}</span>
                                            <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                                        </label>
                                        {imagePreview && (
                                            <img src={imagePreview} alt="Preview" className="w-14 h-14 rounded-lg object-cover border" />
                                        )}
                                    </div>
                                </div>

                                <textarea
                                    placeholder="Description"
                                    className="w-full px-4 py-2 border rounded-xl"
                                    value={newProduct.description}
                                    onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                                />
                                <textarea
                                    placeholder={"Specs, one per line (Label: value)\nBattery: 2000 mAh"}
                                    rows={4}
                                    className="w-full px-4 py-2 border rounded-xl font-mono-tech text-sm"
                                    value={newProduct.specs}
                                    onChange={e => setNewProduct({ ...newProduct, specs: e.target.value })}
                                />
                                <input
                                    type="text"
                                    placeholder="Tags (comma separated)"
                                    className="w-full px-4 py-2 border rounded-xl"
                                    value={newProduct.tags}
                                    onChange={e => setNewProduct({ ...newProduct, tags: e.target.value })}
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="flex-1 bg-neutral-900 text-white py-2 rounded-full font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                                    >
                                        <Save className="w-4 h-4" />
                                        {editingId ? 'Save Changes' : 'Add Product'}
                                    </button>
                                    {editingId && (
                                        <button
                                            type="button"
                                            onClick={resetForm}
                                            className="px-4 py-2 rounded-full border border-neutral-200 text-neutral-600 hover:text-neutral-900 dark:text-white flex items-center gap-2"
                                        >
                                            <XCircle className="w-4 h-4" />
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>

                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg">Products</h3>
                            <button
                                type="button"
                                onClick={handleDeleteAllProducts}
                                className="px-4 py-2 rounded-full text-sm font-semibold text-red-600 border border-red-200 hover:bg-red-50"
                            >
                                Delete All Products
                            </button>
                        </div>
                        {stats.products.length === 0 ? (
                            <div className="text-sm text-neutral-500 bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-100">
                                No products available.
                            </div>
                        ) : (
                            stats.products.map(product => (
                                <div key={product.id} className="bg-white dark:bg-neutral-900 p-4 rounded-xl shadow-sm border border-neutral-100 flex items-center justify-between">
                                    <div className="flex items-center space-x-4">
                                        <img
                                            src={product.image || '/placeholder.svg'}
                                            alt={product.name}
                                            className="w-16 h-16 rounded-lg object-cover bg-neutral-100"
                                        />
                                        <div>
                                            <h4 className="font-bold">{product.name}</h4>
                                            <p className="text-sm text-neutral-500">{product.category} - {Number(product.price).toLocaleString()} EGP</p>
                                            <p className={`text-xs font-mono-tech ${Number(product.stock) <= 0 ? 'text-red-500' : Number(product.stock) <= 5 ? 'text-amber-500' : 'text-green-500'}`}>
                                                stock: {product.stock ?? 0}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleEditProduct(product)}
                                            className="text-neutral-500 hover:bg-neutral-100 p-2 rounded-full"
                                            title="Edit"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteProduct(product.id)}
                                            className="text-red-500 hover:bg-red-50 px-3 py-2 rounded-full flex items-center gap-1 text-sm"
                                            title="Delete"
                                        >
                                            <X className="w-4 h-4" />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'users' && (
                <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 overflow-hidden">
                    <div className="p-6 border-b border-neutral-100 font-bold text-lg">Users</div>
                    {userMessage && (
                        <div className={`mx-6 mt-4 rounded-xl px-4 py-3 text-sm ${userMessage.type === 'error'
                            ? 'bg-red-50 text-red-600 border border-red-200'
                            : 'bg-green-50 text-green-600 border border-green-200'
                            }`}>
                            {userMessage.text}
                        </div>
                    )}
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-neutral-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">ID</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Username</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Email</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Phone</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Role</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Created</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-neutral-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {usersLoading ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-6 text-sm text-neutral-500">Loading users...</td>
                                    </tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-6 text-sm text-neutral-500">No users found.</td>
                                    </tr>
                                ) : (
                                    users.map((u) => (
                                        <tr key={u.id}>
                                            <td className="px-6 py-4 text-sm font-medium">#{u.id}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-700">{u.username}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">{u.email || '-'}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">{u.phone || '-'}</td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">
                                                <select
                                                    value={u.role}
                                                    onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                                                    disabled={Number(user?.id) === u.id}
                                                    className="border border-neutral-200 rounded px-2 py-1 text-xs disabled:text-neutral-400"
                                                >
                                                    <option value="customer">customer</option>
                                                    <option value="admin">admin</option>
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-neutral-500">
                                                {u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}
                                            </td>
                                            <td className="px-6 py-4 text-sm">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteUser(u.id)}
                                                    disabled={Number(user?.id) === u.id}
                                                    className="text-red-500 hover:text-red-600 disabled:text-neutral-400 disabled:cursor-not-allowed"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'settings' && (
                <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                    <h3 className="font-bold text-lg mb-4">Social Links</h3>
                    {socialMessage && (
                        <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${socialMessage.type === 'error'
                            ? 'bg-red-50 text-red-600 border border-red-200'
                            : 'bg-green-50 text-green-600 border border-green-200'
                            }`}>
                            {socialMessage.text}
                        </div>
                    )}
                    <form onSubmit={handleSaveSocialLinks} className="space-y-4 max-w-xl">
                        <input
                            type="text"
                            placeholder="Facebook URL"
                            className="w-full px-4 py-2 border rounded-xl"
                            value={socialLinks.facebook}
                            onChange={e => setSocialLinks({ ...socialLinks, facebook: e.target.value })}
                        />
                        <input
                            type="text"
                            placeholder="Instagram URL"
                            className="w-full px-4 py-2 border rounded-xl"
                            value={socialLinks.instagram}
                            onChange={e => setSocialLinks({ ...socialLinks, instagram: e.target.value })}
                        />
                        <input
                            type="text"
                            placeholder="Twitter URL"
                            className="w-full px-4 py-2 border rounded-xl"
                            value={socialLinks.twitter}
                            onChange={e => setSocialLinks({ ...socialLinks, twitter: e.target.value })}
                        />
                        <button
                            type="submit"
                            disabled={socialLoading}
                            className="px-6 py-2 rounded-full bg-neutral-900 text-white font-bold disabled:opacity-60"
                        >
                            {socialLoading ? 'Saving...' : 'Save Links'}
                        </button>
                    </form>
                </div>
            )}

            {activeTab === 'messages' && (
                <AdminMessages />
            )}
        </div>
    );
};

export default AdminDashboard;
