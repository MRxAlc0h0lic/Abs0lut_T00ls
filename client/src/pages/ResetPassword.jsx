import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Sparkles, Lock } from 'lucide-react';
import { apiFetch } from '../lib/api';

const ResetPassword = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const params = new URLSearchParams(location.search);
    const [token, setToken] = useState(params.get('token') || '');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus(null);

        if (!token) {
            setStatus({ type: 'error', text: 'Reset token is required.' });
            return;
        }
        if (password.length < 6) {
            setStatus({ type: 'error', text: 'Password must be at least 6 characters.' });
            return;
        }
        if (password !== confirmPassword) {
            setStatus({ type: 'error', text: 'Passwords do not match.' });
            return;
        }

        setLoading(true);
        try {
            const res = await apiFetch('/api/users/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password })
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Reset failed');
            }
            setStatus({ type: 'success', text: 'Password updated successfully. Redirecting to login...' });
            setTimeout(() => navigate('/login'), 1200);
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
                        Choose a new password
                    </div>
                    <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Reset Password</h1>
                    <p className="text-neutral-500">Set a new password for your account.</p>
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
                        <label className="block text-sm font-medium text-neutral-700">Reset Token</label>
                        <input
                            type="text"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            placeholder="Paste your reset token"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">New Password</label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Create a new password"
                                required
                                className="w-full px-4 py-3 pr-12 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">Confirm Password</label>
                        <div className="relative">
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm your new password"
                                required
                                className={`w-full px-4 py-3 pr-12 rounded-xl border bg-white dark:bg-neutral-900 focus:outline-none focus:ring-2 transition-all ${confirmPassword && password !== confirmPassword
                                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                                    : 'border-neutral-200 focus:border-brand-500 focus:ring-brand-500/20'
                                    }`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                            >
                                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full btn-brand flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            'Updating...'
                        ) : (
                            <>
                                <Lock className="w-5 h-5" />
                                Update Password
                            </>
                        )}
                    </button>
                </form>

                <p className="text-center text-neutral-600">
                    Back to{' '}
                    <Link to="/login" className="text-brand-500 font-medium hover:text-brand-600 inline-flex items-center gap-1">
                        Sign in <ArrowRight className="w-4 h-4" />
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default ResetPassword;
