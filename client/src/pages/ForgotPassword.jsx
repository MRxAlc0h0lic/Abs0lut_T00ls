import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState(null);
    const [resetToken, setResetToken] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus(null);
        setResetToken('');

        if (!email || !email.includes('@')) {
            setStatus({ type: 'error', text: 'Please enter a valid email.' });
            return;
        }

        setLoading(true);
        try {
            const res = await apiFetch('/api/users/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Unable to process request');
            }
            if (data.resetToken) {
                setResetToken(data.resetToken);
            }
            setStatus({ type: 'success', text: 'If the account exists, a reset link will be sent.' });
        } catch (err) {
            setStatus({ type: 'error', text: err.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
            <div className="w-full max-w-md space-y-8 animate-fade-in-up">
                <div className="text-center space-y-2">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-100 text-brand-600 text-sm font-medium">
                        <Sparkles className="w-4 h-4" />
                        Reset your password
                    </div>
                    <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Forgot Password</h1>
                    <p className="text-neutral-500">Enter your email and we will help you reset it.</p>
                </div>

                <form onSubmit={handleSubmit} className="glass rounded-3xl p-8 space-y-6">
                    {status && (
                        <div className={`p-4 rounded-xl text-sm text-center ${status.type === 'error'
                            ? 'bg-red-50 border border-red-200 text-red-600'
                            : 'bg-green-50 border border-green-200 text-green-600'
                            }`}>
                            {status.text}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">Email</label>
                        <div className="relative">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                                className="w-full px-4 py-3 pr-12 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                            />
                            <Mail className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400" />
                        </div>
                    </div>

                    {resetToken && (
                        <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 text-sm text-neutral-700">
                            <p className="font-semibold">Dev reset token:</p>
                            <code className="block mt-2 break-all">{resetToken}</code>
                            <Link
                                to={`/reset-password?token=${resetToken}`}
                                className="inline-flex items-center gap-1 text-brand-500 font-medium mt-3"
                            >
                                Continue to reset <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full btn-brand flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Sending...' : 'Send reset link'}
                    </button>
                </form>

                <p className="text-center text-neutral-600">
                    Remembered your password?{' '}
                    <Link to="/login" className="text-brand-500 font-medium hover:text-brand-600 inline-flex items-center gap-1">
                        Sign in <ArrowRight className="w-4 h-4" />
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default ForgotPassword;
