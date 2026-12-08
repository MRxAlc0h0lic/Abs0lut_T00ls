import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, Users, ImagePlus } from 'lucide-react';
import { apiFetch, assetUrl } from '../lib/api';

const AdminMessages = () => {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [selectedUserId, setSelectedUserId] = useState('');
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [error, setError] = useState(null);

    const fetchUsers = async () => {
        setLoadingUsers(true);
        try {
            const res = await apiFetch('/api/admin/users', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            setUsers(Array.isArray(data) ? data.filter(u => u.role !== 'admin') : []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingUsers(false);
        }
    };

    const fetchMessages = async (userId) => {
        if (!userId) return;
        setLoadingMessages(true);
        try {
            const res = await apiFetch(`/api/messages/with-user/${userId}`, {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to load messages');
            setMessages(Array.isArray(data.messages) ? data.messages : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoadingMessages(false);
        }
    };

    useEffect(() => {
        if (user?.token) fetchUsers();
    }, [user?.token]);

    useEffect(() => {
        if (selectedUserId) {
            fetchMessages(selectedUserId);
        } else {
            setMessages([]);
        }
    }, [selectedUserId]);

    useEffect(() => {
        if (!imageFile && imagePreview) {
            setImagePreview('');
        }
    }, [imageFile, imagePreview]);

    const handleSend = async (e) => {
        e.preventDefault();
        const body = input.trim();
        if ((!body && !imageFile) || !selectedUserId) return;
        setError(null);
        try {
            let res;
            if (imageFile) {
                const formData = new FormData();
                if (body) formData.append('body', body);
                formData.append('image', imageFile);
                res = await apiFetch(`/api/messages/to-user/${selectedUserId}`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${user.token}` },
                    body: formData
                });
            } else {
                res = await apiFetch(`/api/messages/to-user/${selectedUserId}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${user.token}`
                    },
                    body: JSON.stringify({ body })
                });
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Failed to send');
            setInput('');
            setImageFile(null);
            setImagePreview('');
            fetchMessages(selectedUserId);
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
            <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-brand-500" />
                <h3 className="text-xl font-bold">Customer Messages</h3>
            </div>

            {error && (
                <div className="mb-4 rounded-xl px-4 py-2 text-sm bg-red-50 text-red-600 border border-red-200">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-600">Select customer</label>
                    <select
                        value={selectedUserId}
                        onChange={(e) => setSelectedUserId(e.target.value)}
                        className="w-full px-4 py-2 border rounded-xl"
                        disabled={loadingUsers}
                    >
                        <option value="">Choose user</option>
                        {users.map(u => (
                            <option key={u.id} value={u.id}>{u.username} (#{u.id})</option>
                        ))}
                    </select>
                </div>

                <div className="lg:col-span-2">
                    <div className="border border-neutral-100 rounded-2xl p-4 max-h-72 overflow-auto">
                        {loadingMessages ? (
                            <p className="text-neutral-500">Loading messages...</p>
                        ) : messages.length === 0 ? (
                            <p className="text-neutral-500">No messages.</p>
                        ) : (
                            <div className="space-y-2">
                                {messages.map(msg => {
                                    const isMine = msg.sender_id === user.id;
                                    return (
                                        <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[70%] rounded-2xl px-3 py-2 text-sm ${isMine
                                                ? 'bg-neutral-900 text-white'
                                                : 'bg-neutral-100 text-neutral-700'
                                                }`}>
                                                {msg.body && <p className="whitespace-pre-wrap">{msg.body}</p>}
                                                {msg.image && (
                                                    <img
                                                        src={assetUrl(msg.image)}
                                                        alt="Attachment"
                                                        className="mt-2 rounded-xl max-h-60 object-cover"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSend} className="mt-3 flex gap-2">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type a reply..."
                            className="flex-1 px-4 py-2 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500"
                            disabled={!selectedUserId}
                        />
                        <label className="px-3 py-2 rounded-xl border border-neutral-200 cursor-pointer text-neutral-600 hover:border-brand-500">
                            <ImagePlus className="w-4 h-4" />
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files && e.target.files[0];
                                    if (!file) return;
                                    if (imagePreview) {
                                        URL.revokeObjectURL(imagePreview);
                                    }
                                    setImageFile(file);
                                    setImagePreview(URL.createObjectURL(file));
                                }}
                            />
                        </label>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-60"
                            disabled={!selectedUserId}
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </form>
                    {imagePreview && (
                        <div className="mt-3 flex items-center gap-3">
                            <img src={assetUrl(imagePreview)} alt="Preview" className="w-20 h-20 object-cover rounded-xl border" />
                            <button
                                type="button"
                                onClick={() => {
                                    if (imagePreview) {
                                        URL.revokeObjectURL(imagePreview);
                                    }
                                    setImageFile(null);
                                    setImagePreview('');
                                }}
                                className="text-sm text-red-500"
                            >
                                Remove
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminMessages;
