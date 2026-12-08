import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, User, LogOut, Heart } from 'lucide-react';
import { Camera, Package, CheckCircle, Clock, XCircle, Lock, Mail, Phone, Calendar, Edit3, Save, X } from 'lucide-react';
import { apiFetch, assetUrl } from '../lib/api';

const Profile = () => {
    const { user, login, logout } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState(null);
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordMessage, setPasswordMessage] = useState(null);
    const [passwordLoading, setPasswordLoading] = useState(false);

    // Profile editing state
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({ username: '', email: '', phone: '' });
    const [editLoading, setEditLoading] = useState(false);
    const [editMessage, setEditMessage] = useState(null);

    const fetchProfile = async () => {
        try {
            const res = await apiFetch('/api/users/profile', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setProfile(data);
                setEditForm({
                    username: data.username || '',
                    email: data.email || '',
                    phone: data.phone || ''
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };
    const fetchOrders = async () => {
        try {
            const res = await apiFetch('/api/orders/my', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            if (res.ok && Array.isArray(data)) setOrders(data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            await Promise.all([fetchProfile(), fetchOrders()]);
            setLoading(false);
        };
        if (user?.token) load();
    }, [user?.token]);

    const handleUpload = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        setMessage(null);
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('image', file);
            const res = await apiFetch('/api/users/profile', {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${user.token}` },
                body: formData
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to upload photo');
            }
            setProfile(prev => prev ? { ...prev, profile_image: data.user?.profile_image || prev.profile_image } : prev);
            setMessage({ type: 'success', text: 'Profile photo updated.' });
        } catch (err) {
            setMessage({ type: 'error', text: err.message });
        } finally {
            setUploading(false);
        }
    };

    const handleEditProfile = async (e) => {
        e.preventDefault();
        setEditMessage(null);
        setEditLoading(true);
        try {
            const res = await apiFetch('/api/users/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify(editForm)
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to update profile');
            }
            setProfile(data.user);
            // Update auth context with new username
            if (data.user.username && data.user.username !== user.username) {
                login({ ...user, username: data.user.username });
            }
            setEditMessage({ type: 'success', text: 'Profile updated successfully.' });
            setIsEditing(false);
        } catch (err) {
            setEditMessage({ type: 'error', text: err.message });
        } finally {
            setEditLoading(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPasswordMessage(null);
        if (!passwordForm.currentPassword || !passwordForm.newPassword) {
            setPasswordMessage({ type: 'error', text: 'Please fill all password fields.' });
            return;
        }
        if (passwordForm.newPassword.length < 6) {
            setPasswordMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
            return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
            return;
        }
        setPasswordLoading(true);
        try {
            const res = await apiFetch('/api/users/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || 'Failed to update password');
            }
            setPasswordMessage({ type: 'success', text: 'Password updated successfully.' });
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            setPasswordMessage({ type: 'error', text: err.message });
        } finally {
            setPasswordLoading(false);
        }
    };

    if (loading) {
        return <div className="text-center py-20">Loading...</div>;
    }

    if (!profile) {
        return <div className="text-center py-20">Profile not found.</div>;
    }

    const completedOrders = orders.filter(o => o.status === 'completed').length;
    const pendingOrders = orders.filter(o => o.status === 'pending').length;

    return (
        <div className="space-y-10">
            {/* Profile Header Card */}
            <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                    <div className="relative">
                        <div className="w-24 h-24 rounded-full bg-neutral-100 overflow-hidden flex items-center justify-center">
                            {profile.profile_image ? (
                                <img
                                    src={assetUrl(profile.profile_image)}
                                    alt={profile.username}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <span className="text-2xl font-bold text-neutral-400">
                                    {profile.username?.charAt(0)?.toUpperCase()}
                                </span>
                            )}
                        </div>
                        <label className="absolute -bottom-1 -right-1 bg-neutral-900 text-white p-2 rounded-full cursor-pointer hover:bg-neutral-800 transition">
                            <Camera className="w-4 h-4" />
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleUpload}
                                disabled={uploading}
                            />
                        </label>
                    </div>
                    <div className="flex-1 space-y-2">
                        <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">{profile.username}</h2>
                        <p className="text-neutral-500">{profile.email}</p>
                        {profile.phone && <p className="text-neutral-500">{profile.phone}</p>}
                        <div className="flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold">
                                <User className="w-3 h-3" /> {profile.role}
                            </span>
                            {profile.created_at && (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-50 text-brand-600 text-xs font-semibold">
                                    <Calendar className="w-3 h-3" /> Member since {new Date(profile.created_at).toLocaleDateString()}
                                </span>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={() => setIsEditing(!isEditing)}
                        className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition-all duration-300 ease-in-out flex items-center gap-2 transform hover:scale-105 active:scale-95 hover:shadow-md"
                    >
                        <Edit3 className="w-4 h-4" /> Edit Profile
                    </button>
                    {/* Logout */}
                    <button 
                        onClick={handleLogout} 
                        className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition-all duration-300 ease-in-out flex items-center gap-2 transform hover:scale-105 active:scale-95 hover:shadow-md"
                    >
                        <LogOut className="w-5 h-5" /> Logout
                    </button>
                    
                </div>
                {message && (
                    <div className={`mt-4 rounded-xl px-4 py-2 text-sm ${message.type === 'error'
                        ? 'bg-red-50 text-red-600 border border-red-200'
                        : 'bg-green-50 text-green-600 border border-green-200'
                        }`}>
                        {message.text}
                    </div>
                )}
            </div>

            {/* Edit Profile Form */}
            {isEditing && (
                <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Edit3 className="w-5 h-5 text-brand-500" />
                        <h3 className="text-xl font-bold">Edit Profile</h3>
                    </div>
                    {editMessage && (
                        <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${editMessage.type === 'error'
                            ? 'bg-red-50 text-red-600 border border-red-200'
                            : 'bg-green-50 text-green-600 border border-green-200'
                            }`}>
                            {editMessage.text}
                        </div>
                    )}
                    <form onSubmit={handleEditProfile} className="space-y-4 max-w-xl">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                                <User className="w-4 h-4" /> Username
                            </label>
                            <input
                                type="text"
                                placeholder="Username"
                                className="w-full px-4 py-2 border rounded-xl"
                                value={editForm.username}
                                onChange={e => setEditForm({ ...editForm, username: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                                <Mail className="w-4 h-4" /> Email
                            </label>
                            <input
                                type="email"
                                placeholder="Email"
                                className="w-full px-4 py-2 border rounded-xl"
                                value={editForm.email}
                                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                                <Phone className="w-4 h-4" /> Phone
                            </label>
                            <input
                                type="tel"
                                placeholder="Phone number"
                                className="w-full px-4 py-2 border rounded-xl"
                                value={editForm.phone}
                                onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                            />
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="submit"
                                disabled={editLoading}
                                className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition-all duration-300 ease-in-out flex items-center gap-2 transform hover:scale-105 active:scale-95 hover:shadow-md"
                            >
                                <Save className="w-4 h-4" />
                                {editLoading ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsEditing(false);
                                    setEditForm({
                                        username: profile.username || '',
                                        email: profile.email || '',
                                        phone: profile.phone || ''
                                    });
                                    setEditMessage(null);
                                }}
                                className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition-all duration-300 ease-in-out flex items-center gap-2 transform hover:scale-105 active:scale-95 hover:shadow-md"
                            >
                                <X className="w-4 h-4" /> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Account Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-full"><Package className="w-5 h-5" /></div>
                    <div>
                        <p className="text-neutral-500 text-sm">Total Orders</p>
                        <h3 className="text-2xl font-bold">{orders.length}</h3>
                    </div>
                </div>
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 flex items-center space-x-4">
                    <div className="p-3 bg-green-100 text-green-600 rounded-full"><CheckCircle className="w-5 h-5" /></div>
                    <div>
                        <p className="text-neutral-500 text-sm">Completed</p>
                        <h3 className="text-2xl font-bold">{completedOrders}</h3>
                    </div>
                </div>
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl shadow-sm border border-neutral-100 flex items-center space-x-4">
                    <div className="p-3 bg-yellow-100 text-yellow-600 rounded-full"><Clock className="w-5 h-5" /></div>
                    <div>
                        <p className="text-neutral-500 text-sm">Pending</p>
                        <h3 className="text-2xl font-bold">{pendingOrders}</h3>
                    </div>
                </div>
            </div>

            {/* Orders Section */}
            <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Package className="w-5 h-5 text-brand-500" />
                    <h3 className="text-xl font-bold">Your Orders</h3>
                </div>

                {orders.length === 0 ? (
                    <p className="text-neutral-500">No orders yet.</p>
                ) : (
                    <div className="space-y-4">
                        {orders.map(order => (
                            <div key={order.id} className="border border-neutral-100 rounded-2xl p-4">
                                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                    <div>
                                        <p className="font-semibold">Order #{order.id}</p>
                                        <p className="text-sm text-neutral-500">
                                            {order.timestamp ? new Date(order.timestamp).toLocaleString() : ''}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {order.status === 'completed' ? (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                                                <CheckCircle className="w-3 h-3" /> Completed
                                            </span>
                                        ) : order.status === 'cancelled' ? (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                                                <XCircle className="w-3 h-3" /> Cancelled
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">
                                                <Clock className="w-3 h-3" /> Pending
                                            </span>
                                        )}
                                        <span className="text-sm font-bold text-neutral-900 dark:text-white">{order.total} EGP</span>
                                    </div>
                                </div>
                                {order.items && order.items.length > 0 && (
                                    <ul className="mt-3 space-y-1 text-sm text-neutral-600">
                                        {order.items.map((item, idx) => (
                                            <li key={`${order.id}-${idx}`}>
                                                {item.name} × {item.quantity}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Change Password Section */}
            <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Lock className="w-5 h-5 text-brand-500" />
                    <h3 className="text-xl font-bold">Change Password</h3>
                </div>
                {passwordMessage && (
                    <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${passwordMessage.type === 'error'
                        ? 'bg-red-50 text-red-600 border border-red-200'
                        : 'bg-green-50 text-green-600 border border-green-200'
                        }`}>
                        {passwordMessage.text}
                    </div>
                )}
                <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
                    <input
                        type="password"
                        placeholder="Current password"
                        className="w-full px-4 py-2 border rounded-xl"
                        value={passwordForm.currentPassword}
                        onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    />
                    <input
                        type="password"
                        placeholder="New password"
                        className="w-full px-4 py-2 border rounded-xl"
                        value={passwordForm.newPassword}
                        onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    />
                    <input
                        type="password"
                        placeholder="Confirm new password"
                        className="w-full px-4 py-2 border rounded-xl"
                        value={passwordForm.confirmPassword}
                        onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    />
                    <button
                        type="submit"
                        disabled={passwordLoading}
                        className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 hover:border-brand-400 hover:text-brand-500 transition-all duration-300 ease-in-out flex items-center gap-2 transform hover:scale-105 active:scale-95 hover:shadow-md"
                    >
                        {passwordLoading ? 'Saving...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Profile;

