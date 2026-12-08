import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Truck, Cpu, GraduationCap, ArrowRight, Terminal } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { apiFetch, assetUrl } from '../lib/api';

const features = [
    { icon: Cpu, title: 'Pentest-Grade Hardware', desc: 'Dual-RF multi-tools, field kits and RF test modules' },
    { icon: Shield, title: 'Secure Checkout', desc: 'Protected accounts and order tracking' },
    { icon: Truck, title: 'Delivery Across Egypt', desc: 'Free shipping on orders over 500 EGP' },
    { icon: GraduationCap, title: 'Built for Learners', desc: 'Kits and tools for students and hobbyists' },
];

const Home = () => {
    const [featuredProducts, setFeaturedProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await apiFetch('/api/products?sort=newest');
                const data = await res.json();
                setFeaturedProducts(Array.isArray(data) ? data.slice(0, 4) : []);
            } catch (err) {
                console.error('Error fetching products:', err);
            }
            try {
                const res = await apiFetch('/api/categories');
                const data = await res.json();
                setCategories(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error('Error fetching categories:', err);
            }
        };
        load();
    }, []);

    return (
        <div className="space-y-20 pb-20">
            {/* Hero */}
            <section className="cyber-hero rounded-3xl overflow-hidden">
                <div className="relative z-10 grid lg:grid-cols-2 gap-10 items-center p-8 md:p-14 lg:p-20">
                    <div className="space-y-6 text-center lg:text-left">
                        <p className="terminal-label inline-flex items-center gap-2">
                            <Terminal className="w-4 h-4" /> offensive &amp; defensive hardware
                        </p>
                        <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight">
                            <span className="font-mono-tech glow-text">Abs0lut</span>{' '}
                            <span className="font-mono-tech text-brand-400 glow-text cursor-blink">T00ls</span>
                        </h1>
                        <p className="text-lg text-neutral-300 max-w-xl mx-auto lg:mx-0">
                            Cybersecurity hardware for students, researchers and pentesters: the Abs0lut 0.1
                            Dual-RF multi-tool, the CYD field kit, RF test modules and everything you need to learn hands-on.
                        </p>
                        <div className="flex flex-wrap gap-4 justify-center lg:justify-start pt-2">
                            <Link to="/shop" className="btn-brand inline-flex items-center gap-2">
                                Shop Hardware <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link
                                to="/shop?category=multi-tools"
                                className="inline-flex items-center gap-2 px-8 py-3 rounded-xl font-semibold text-brand-300 border border-brand-400/40 hover:bg-brand-400/10 transition"
                            >
                                Explore Multi-Tools
                            </Link>
                        </div>
                    </div>

                    <div className="relative hidden lg:flex justify-center">
                        <div className="absolute inset-0 rounded-full bg-brand-400/10 blur-3xl" />
                        <img
                            src={assetUrl('/catalog/photos/abs0lut-0-1.jpg')}
                            alt="Abs0lut 0.1 Dual-RF handheld multi-tool with OLED screen and antenna"
                            width="900"
                            height="1200"
                            className="relative w-[320px] aspect-[3/4] object-cover rounded-3xl border border-brand-400/30 shadow-2xl shadow-brand-500/20 animate-float"
                        />
                    </div>
                </div>
            </section>

            {/* Features Bar */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {features.map((feature) => (
                    <div key={feature.title} className="flex items-start gap-4 p-5 rounded-2xl glass card-hover">
                        <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-400/10">
                            <feature.icon className="w-6 h-6 text-brand-500" />
                        </div>
                        <div>
                            <h4 className="font-bold text-neutral-900">{feature.title}</h4>
                            <p className="text-sm text-neutral-500">{feature.desc}</p>
                        </div>
                    </div>
                ))}
            </section>

            {/* Featured Products */}
            {featuredProducts.length > 0 && (
                <section>
                    <div className="flex items-end justify-between mb-8">
                        <div>
                            <p className="terminal-label mb-1">latest drops</p>
                            <h2 className="text-3xl font-bold text-neutral-900">New Arrivals</h2>
                            <p className="text-neutral-500 mt-1">Fresh hardware, ready to ship</p>
                        </div>
                        <Link
                            to="/shop"
                            className="hidden sm:flex items-center gap-2 text-brand-500 font-medium hover:gap-3 transition-all"
                        >
                            View All <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        {featuredProducts.map((product, index) => (
                            <ProductCard key={product.id} product={product} index={index} />
                        ))}
                    </div>
                </section>
            )}

            {/* Categories Grid */}
            {categories.length > 0 && (
                <section>
                    <div className="text-center mb-10">
                        <p className="terminal-label mb-1">browse</p>
                        <h2 className="text-3xl font-bold text-neutral-900">Shop by Category</h2>
                        <p className="text-neutral-500 mt-2">Pick your attack surface</p>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {categories.map((category, i) => (
                            <Link
                                key={category.id}
                                to={`/shop?category=${encodeURIComponent(category.name)}`}
                                className="group relative aspect-[4/5] rounded-2xl overflow-hidden card-hover border border-neutral-200 dark:border-neutral-800"
                                style={{ animationDelay: `${i * 0.1}s` }}
                            >
                                <img
                                    src={assetUrl(category.image || '/placeholder.svg')}
                                    alt={category.name}
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/10 to-transparent" />
                                <div className="absolute inset-0 flex flex-col items-center justify-end p-6 text-white">
                                    <h3 className="text-lg font-bold capitalize mb-1 text-center">{category.name}</h3>
                                    <p className="text-sm text-brand-300 font-mono-tech opacity-0 group-hover:opacity-100 transition-opacity">
                                        explore &rarr;
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default Home;
