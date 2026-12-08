import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, User, ImagePlus } from 'lucide-react';
import { apiFetch, assetUrl } from '../lib/api';

const Chat = () => {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [admin, setAdmin] = useState(null);
    const [input, setInput] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState(null);

    const fetchConversation = async () => {
        try {
            const res = await apiFetch('/api/messages/with-admin', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to load messages');
            setAdmin(data.admin);
            setMessages(Array.isArray(data.messages) ? data.messages : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!imageFile && imagePreview) {
            setImagePreview('');
        }
    }, [imageFile, imagePreview]);

    useEffect(() => {
        if (user?.token) fetchConversation();
    }, [user?.token]);

    const handleSend = async (e) => {
        e.preventDefault();
        const body = input.trim();
        if (!body && !imageFile) return;
        setSending(true);
        setError(null);
        try {
            let res;
            if (imageFile) {
                const formData = new FormData();
                if (body) formData.append('body', body);
                formData.append('image', imageFile);
                res = await apiFetch('/api/messages/to-admin', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${user.token}` },
                    body: formData
                });
            } else {
                res = await apiFetch('/api/messages/to-admin', {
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
            await fetchConversation();
        } catch (err) {
            setError(err.message);
        } finally {
            setSending(false);
        }
    };

    if (loading) return <div className="text-center py-20">Loading...</div>;

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-brand-500" />
                    </div>
                    <div>
                        <p className="font-bold">Chat with Admin</p>
                        <p className="text-sm text-neutral-500">{admin?.email || 'Support team'}</p>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-3xl shadow-sm border border-neutral-100 p-6">
                {error && (
                    <div className="mb-4 rounded-xl px-4 py-2 text-sm bg-red-50 text-red-600 border border-red-200">
                        {error}
                    </div>
                )}
                <div className="space-y-3 max-h-96 overflow-auto pr-1">
                    {messages.length === 0 ? (
                        <p className="text-neutral-500">No messages yet.</p>
                    ) : (
                        messages.map((msg) => {
                            const isMine = msg.sender_id === user.id;
                            return (
                                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${isMine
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
                        })
                    )}
                </div>

                <form onSubmit={handleSend} className="mt-4 flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-brand-500"
                    />
                    <label className="px-3 py-3 rounded-xl border border-neutral-200 cursor-pointer text-neutral-600 hover:border-brand-500">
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
                        disabled={sending}
                        className="px-4 py-3 rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-60"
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
    );
};

export default Chat;
