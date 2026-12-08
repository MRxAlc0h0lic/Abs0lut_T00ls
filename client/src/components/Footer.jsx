import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Twitter, Facebook, MapPin, Phone, ShieldAlert } from 'lucide-react';
import { apiFetch, publicUrl } from '../lib/api';

const SOCIAL = [
    { key: 'instagram', icon: Instagram, label: 'Instagram' },
    { key: 'twitter', icon: Twitter, label: 'Twitter' },
    { key: 'facebook', icon: Facebook, label: 'Facebook' },
];

const normalizeUrl = (value) => {
    if (!value) return '';
    const trimmed = String(value).trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    return `https://${trimmed}`;
};

const loadSocialLinks = async () => {
    const res = await apiFetch('/api/settings/social-links');
    const data = await res.json();
    return SOCIAL
        .map((link) => ({ ...link, href: normalizeUrl(data[link.key]) }))
        .filter((link) => link.href);
};

const Footer = () => {
    const footerLinks = {
        shop: [
            { label: 'All Products', to: '/shop' },
            { label: 'New Arrivals', to: '/shop?sort=newest' },
            { label: 'Multi-Tools', to: '/shop?category=multi-tools' },
            { label: 'Audio & Privacy', to: '/shop?category=audio%20%26%20privacy' },
        ],
        support: [
            { label: 'Contact Us', to: '/chat' },
            { label: 'My Account', to: '/profile' },
            { label: 'Wishlist', to: '/favorites' },
            { label: 'Cart', to: '/cart' },
        ],
    };

    const [socialLinks, setSocialLinks] = useState([]);

    useEffect(() => {
        let alive = true;
        const fetchSocialLinks = () =>
            loadSocialLinks()
                .then((links) => { if (alive) setSocialLinks(links); })
                .catch((err) => console.error(err));
        fetchSocialLinks();
        const handleUpdate = () => fetchSocialLinks();
        window.addEventListener('social-links-updated', handleUpdate);
        return () => {
            alive = false;
            window.removeEventListener('social-links-updated', handleUpdate);
        };
    }, []);

    return (
        <footer className="bg-neutral-950 text-white mt-auto border-t border-brand-400/20">
            <div className="container mx-auto px-4 py-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
                    {/* Brand Column */}
                    <div className="space-y-6">
                        <Link to="/" className="inline-flex items-center gap-2.5">
                            <img src={publicUrl('logo.svg')} alt="" className="h-9 w-9" />
                            <span className="font-mono-tech text-2xl font-bold tracking-tight">
                                Abs0lut<span className="text-brand-400"> T00ls</span>
                            </span>
                        </Link>
                        <p className="text-neutral-400 text-sm leading-relaxed">
                            Cybersecurity hardware and pentesting gear for students, researchers and hobbyists.
                            Dual-RF multi-tools, field kits and RF test modules, delivered across Egypt.
                        </p>
                        {socialLinks.length > 0 && (
                            <div className="flex gap-3">
                                {socialLinks.map((social) => (
                                    <a
                                        key={social.label}
                                        href={social.href}
                                        className="p-2.5 rounded-lg bg-white/10 text-white hover:bg-brand-500 hover:scale-110 transition-all duration-300"
                                        aria-label={social.label}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <social.icon className="w-4 h-4" />
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Shop Links */}
                    <div>
                        <h4 className="font-bold text-lg mb-6">Shop</h4>
                        <ul className="space-y-3">
                            {footerLinks.shop.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to} className="text-neutral-400 hover:text-brand-400 transition-colors text-sm">
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Support Links */}
                    <div>
                        <h4 className="font-bold text-lg mb-6">Support</h4>
                        <ul className="space-y-3">
                            {footerLinks.support.map((link) => (
                                <li key={link.label}>
                                    <Link to={link.to} className="text-neutral-400 hover:text-brand-400 transition-colors text-sm">
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div className="space-y-6">
                        <h4 className="font-bold text-lg mb-6">Contact</h4>
                        <div className="space-y-2">
                            <p className="flex items-center gap-2 text-sm text-neutral-400">
                                <MapPin className="w-4 h-4 text-brand-400" />
                                Cairo, Egypt
                            </p>
                            <p className="flex items-center gap-2 text-sm text-neutral-400">
                                <Phone className="w-4 h-4 text-brand-400" />
                                +201140406008
                            </p>
                        </div>
                    </div>
                </div>

                {/* Legal notice */}
                <div className="mt-12 flex gap-3 rounded-xl border border-brand-400/20 bg-brand-400/5 p-4 text-xs text-neutral-400">
                    <ShieldAlert className="w-5 h-5 shrink-0 text-brand-400" />
                    <p>
                        <span className="font-mono-tech text-brand-300">Responsible use:</span> all hardware is sold for education,
                        authorized security testing and research. Using radio, jamming or cloning equipment against networks or
                        devices you do not own or have written permission to test is illegal. Customers are responsible for
                        complying with local law.
                    </p>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-white/10">
                <div className="container mx-auto px-4 py-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-neutral-500">
                        <p>&copy; {new Date().getFullYear()} Abs0lut T00ls. All rights reserved.</p>
                        <p className="font-mono-tech text-neutral-500">$ built in Egypt</p>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
