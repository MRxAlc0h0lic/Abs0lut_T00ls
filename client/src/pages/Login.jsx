import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Sparkles, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';

const Login = () => {
    const [formData, setFormData] = useState({ username: '', password: '' });
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await apiFetch('/api/users/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            let data = {};
            try {
                data = await res.json();
            } catch {
                const text = await res.text().catch(() => '');
                data = text ? { error: text } : {};
            }

            if (res.ok && data.success) {
                login(data);
                if (data.role === 'admin') navigate('/admin/dashboard');
                else navigate('/');
            } else {
                setError(data.error || 'Invalid credentials');
            }
        } catch {
            setError('Cannot reach the server. Make sure the backend is running on port 3000.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4">
            <div className="w-full max-w-md space-y-8 animate-fade-in-up">
                {/* Header */}
                <div className="text-center space-y-2">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-100 text-brand-600 text-sm font-medium">
                        <Sparkles className="w-4 h-4" />
                        Welcome back!
                    </div>
                    <h1 className="text-4xl font-bold text-neutral-900 dark:text-white">Sign In</h1>
                    <p className="text-neutral-500">
                        Enter your details to access your account
                    </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="glass rounded-3xl p-8 space-y-6">
                    {/* Error Message */}
                    {error && (
                        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-center animate-shake">
                            {error}
                        </div>
                    )}

                    {/* Username/Email Field */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">
                            Username or Email
                        </label>
                        <input
                            type="text"
                            value={formData.username}
                            onChange={e => setFormData({ ...formData, username: e.target.value })}
                            placeholder="Enter your username or email"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                        />
                    </div>

                    {/* Password Field */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                placeholder="Enter your password"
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

                    {/* Forgot Password */}
                    <div className="flex justify-end">
                        <Link to="/forgot-password" className="text-sm text-brand-500 hover:text-brand-600">
                            Forgot password?
                        </Link>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full btn-brand flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Signing in...
                            </>
                        ) : (
                            <>
                                <LogIn className="w-5 h-5" />
                                Sign In
                            </>
                        )}
                    </button>

                </form>

                {/* Register Link */}
                <p className="text-center text-neutral-600">
                    Don't have an account?{' '}
                    <Link to="/register" className="text-brand-500 font-medium hover:text-brand-600 inline-flex items-center gap-1">
                        Create one <ArrowRight className="w-4 h-4" />
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
