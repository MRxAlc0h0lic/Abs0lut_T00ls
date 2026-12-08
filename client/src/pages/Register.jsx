import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, Sparkles, ArrowRight, Check, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

const Register = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Password strength
    const passwordChecks = {
        length: formData.password.length >= 6,
        hasNumber: /\d/.test(formData.password),
        hasLetter: /[a-zA-Z]/.test(formData.password),
    };
    const passwordStrength = Object.values(passwordChecks).filter(Boolean).length;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (!formData.email || !formData.email.includes('@')) {
            setError('Valid email is required');
            return;
        }

        if (!passwordChecks.length) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);

        try {
            const res = await apiFetch('/api/users/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: formData.username,
                    email: formData.email,
                    phone: formData.phone,
                    password: formData.password
                })
            });
            const data = await res.json();

            if (data.success) {
                navigate('/login');
            } else {
                setError(data.error || 'Registration failed');
            }
        } catch {
            setError('Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const getPasswordStrengthColor = () => {
        if (passwordStrength === 0) return 'bg-neutral-200';
        if (passwordStrength === 1) return 'bg-red-400';
        if (passwordStrength === 2) return 'bg-brand-400';
        return 'bg-green-400';
    };

    const getPasswordStrengthText = () => {
        if (!formData.password) return '';
        if (passwordStrength === 1) return 'Weak';
        if (passwordStrength === 2) return 'Medium';
        return 'Strong';
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
            <div className="w-full max-w-md space-y-8 animate-fade-in-up">
                {/* Header */}
                <div className="text-center space-y-2">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-100 text-brand-600 text-sm font-medium">
                        <Sparkles className="w-4 h-4" />
                        Join the family!
                    </div>
                    <h1 className="text-4xl font-bold text-neutral-900 dark:text-white">Create Account</h1>
                    <p className="text-neutral-500">
                        Join Abs0lut T00ls and gear up for your next build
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

                    {/* Username Field */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">
                            Username
                        </label>
                        <input
                            type="text"
                            value={formData.username}
                            onChange={e => setFormData({ ...formData, username: e.target.value })}
                            placeholder="Choose a username"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                        />
                    </div>

                    {/* Email Field */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">
                            Email
                        </label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                            placeholder="you@example.com"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
                        />
                    </div>

                    {/* Phone Field */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">
                            Phone <span className="text-neutral-400">(optional)</span>
                        </label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                            placeholder="+201140406008"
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
                                placeholder="Create a password"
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

                        {/* Password Strength */}
                        {formData.password && (
                            <div className="space-y-2">
                                <div className="flex gap-1">
                                    {[1, 2, 3].map(level => (
                                        <div
                                            key={level}
                                            className={`h-1 flex-1 rounded-full transition-colors ${passwordStrength >= level ? getPasswordStrengthColor() : 'bg-neutral-200'
                                                }`}
                                        />
                                    ))}
                                </div>
                                <div className="flex justify-between text-xs">
                                    <span className="text-neutral-500">{getPasswordStrengthText()}</span>
                                    <div className="flex gap-2">
                                        <span className={passwordChecks.length ? 'text-green-600' : 'text-neutral-400'}>
                                            {passwordChecks.length ? <Check className="w-3 h-3 inline" /> : <X className="w-3 h-3 inline" />} 6+ chars
                                        </span>
                                        <span className={passwordChecks.hasNumber ? 'text-green-600' : 'text-neutral-400'}>
                                            {passwordChecks.hasNumber ? <Check className="w-3 h-3 inline" /> : <X className="w-3 h-3 inline" />} Number
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Confirm Password Field */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-neutral-700">
                            Confirm Password
                        </label>
                        <div className="relative">
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={formData.confirmPassword}
                                onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                                placeholder="Confirm your password"
                                required
                                className={`w-full px-4 py-3 pr-12 rounded-xl border bg-white dark:bg-neutral-900 focus:outline-none focus:ring-2 transition-all ${formData.confirmPassword && formData.password !== formData.confirmPassword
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
                        {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                            <p className="text-xs text-red-500">Passwords don't match</p>
                        )}
                    </div>

                    {/* Terms */}
                    <p className="text-xs text-neutral-500 text-center">
                        By creating an account, you agree to our{' '}
                        <a href="#" className="text-brand-500 hover:underline">Terms of Service</a>
                        {' '}and{' '}
                        <a href="#" className="text-brand-500 hover:underline">Privacy Policy</a>
                    </p>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full btn-brand flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Creating account...
                            </>
                        ) : (
                            <>
                                <UserPlus className="w-5 h-5" />
                                Create Account
                            </>
                        )}
                    </button>
                </form>

                {/* Login Link */}
                <p className="text-center text-neutral-600">
                    Already have an account?{' '}
                    <Link to="/login" className="text-brand-500 font-medium hover:text-brand-600 inline-flex items-center gap-1">
                        Sign in <ArrowRight className="w-4 h-4" />
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
