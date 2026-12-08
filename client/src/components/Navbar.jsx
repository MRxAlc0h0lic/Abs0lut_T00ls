import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Heart, Sun, Moon, Menu, X, LayoutDashboard } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useTheme } from '../context/ThemeContext';
import { publicUrl } from '../lib/api';

const iconBtn =
    'relative p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:text-brand-500 dark:hover:text-brand-400 hover:bg-neutral-100 dark:hover:bg-brand-400/10 transition-all';

const Navbar = () => {
    const { count } = useCart();
    const { count: wishlistCount } = useWishlist();
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();
    const [isScrolled, setIsScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Close the mobile menu whenever the route changes (adjust state during render)
    const [menuPath, setMenuPath] = useState(location.pathname);
    if (menuPath !== location.pathname) {
        setMenuPath(location.pathname);
        setMobileMenuOpen(false);
    }

    const isActive = (path) => location.pathname === path;

    const navLinks = [
        { to: '/', label: 'Home' },
        { to: '/shop', label: 'Shop' },
        { to: '/favorites', label: 'Wishlist' },
        ...(user ? [{ to: '/chat', label: 'Chat' }] : []),
        ...(user?.role === 'admin' ? [{ to: '/admin/dashboard', label: 'Admin' }] : [])
    ];

    return (
        <nav
            className={`sticky top-0 z-50 transition-all duration-300 border-b ${isScrolled
                ? 'bg-white/85 dark:bg-neutral-950/90 backdrop-blur-md border-neutral-200 dark:border-neutral-800'
                : 'bg-white dark:bg-neutral-950 border-transparent dark:border-neutral-800'}`}
        >
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2.5" aria-label="Abs0lut T00ls home">
                    <img src={publicUrl('logo.svg')} alt="" className="h-9 w-9" />
                    <span className="font-mono-tech text-xl md:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                        Abs0lut<span className="text-brand-500 dark:text-brand-400"> T00ls</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden md:flex items-center space-x-1">
                    {navLinks.map((link) => (
                        <Link
                            key={link.to}
                            to={link.to}
                            className={`px-4 py-2 font-medium transition-colors relative ${isActive(link.to)
                                ? 'text-brand-500 dark:text-brand-400'
                                : 'text-neutral-600 dark:text-neutral-300 hover:text-brand-500 dark:hover:text-brand-400'}`}
                        >
                            {link.label}
                            {isActive(link.to) && (
                                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-brand-500 dark:bg-brand-400 rounded-full" />
                            )}
                        </Link>
                    ))}
                </div>

                {/* Right Section */}
                <div className="flex items-center space-x-1">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className={iconBtn}
                        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                    >
                        {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                    </button>

                    {user?.role === 'admin' && (
                        <Link to="/admin/dashboard" className={`${iconBtn} hidden sm:inline-flex`} aria-label="Admin dashboard" title="Admin dashboard">
                            <LayoutDashboard className="w-5 h-5" />
                        </Link>
                    )}

                    <Link to={user ? '/profile' : '/login'} className={iconBtn} aria-label={user ? 'Profile' : 'Sign in'}>
                        <User className="w-5 h-5" />
                    </Link>

                    <Link to="/favorites" className={iconBtn} aria-label="Wishlist">
                        <Heart className="w-5 h-5" />
                        {wishlistCount > 0 && (
                            <span className="absolute top-0.5 right-0 bg-brand-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                                {wishlistCount}
                            </span>
                        )}
                    </Link>

                    <Link to="/cart" className={iconBtn} aria-label="Cart">
                        <ShoppingBag className="w-5 h-5" />
                        {count > 0 && (
                            <span className="absolute top-0.5 right-0 bg-brand-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                                {count}
                            </span>
                        )}
                    </Link>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((v) => !v)}
                        className={`${iconBtn} md:hidden`}
                        aria-label="Toggle menu"
                        aria-expanded={mobileMenuOpen}
                    >
                        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {mobileMenuOpen && (
                <div className="md:hidden border-t border-neutral-100 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-4 py-4 space-y-1">
                    {navLinks.map((link) => (
                        <Link
                            key={link.to}
                            to={link.to}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`block px-4 py-2 rounded-lg font-medium transition-colors ${isActive(link.to)
                                ? 'text-brand-500 dark:text-brand-400 bg-brand-50 dark:bg-brand-400/10'
                                : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'}`}
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            )}
        </nav>
    );
};

export default Navbar;
