import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bot, X, Send, RotateCcw, Languages } from 'lucide-react';
import ProductImage from './ProductImage';
import { apiFetch } from '../lib/api';

// Storefront assistant. All answers come from POST /api/assistant/chat, which runs on our
// own server against the live catalog: no API keys or third-party calls from the browser.
// (On the static GitHub Pages build the same assistant code runs in the browser; see lib/staticApi.js.)

const STORAGE_KEY = 'abs0lut-assistant-v1';
const MAX_LEN = 500;

const UI = {
    en: {
        title: 'Abs0lut Assistant',
        status: 'online · live catalog',
        placeholder: 'Ask about products, prices, specs...',
        send: 'Send',
        open: 'Open shopping assistant',
        close: 'Close assistant',
        reset: 'New conversation',
        switchTo: 'العربية',
        switchLabel: 'Switch to Arabic',
        typing: 'Assistant is typing',
        error: "Sorry, I couldn't reach the store server. Please try again.",
        retry: 'Retry',
        view: 'View',
        out: 'Out of stock',
        currency: 'EGP',
        tooLong: `Please keep messages under ${MAX_LEN} characters.`,
        disclaimer: 'Answers come from our catalog. Prices are confirmed at checkout.'
    },
    ar: {
        title: 'مساعد Abs0lut',
        status: 'متصل · الكتالوج المباشر',
        placeholder: 'اسأل عن المنتجات والأسعار والمواصفات...',
        send: 'إرسال',
        open: 'افتح مساعد التسوق',
        close: 'اقفل المساعد',
        reset: 'محادثة جديدة',
        switchTo: 'English',
        switchLabel: 'التحويل للإنجليزية',
        typing: 'المساعد بيكتب',
        error: 'معلش، مقدرتش أوصل لسيرفر المتجر. جرّب تاني.',
        retry: 'حاول تاني',
        view: 'عرض',
        out: 'غير متوفر',
        currency: 'ج.م',
        tooLong: `من فضلك خلي الرسالة أقل من ${MAX_LEN} حرف.`,
        disclaimer: 'الإجابات من الكتالوج بتاعنا. السعر النهائي بيتأكد وقت الطلب.'
    }
};

const dirOf = (lang) => (lang === 'ar' ? 'rtl' : 'ltr');
const ARABIC = /[؀-ۿ]/;

const loadSaved = () => {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && Array.isArray(saved.messages)) return saved;
    } catch {
        // ignore corrupted storage
    }
    return null;
};

const defaultLang = () => {
    try {
        const stored = localStorage.getItem('assistantLang');
        if (stored === 'ar' || stored === 'en') return stored;
    } catch {
        // storage unavailable
    }
    return typeof navigator !== 'undefined' && /^ar\b/i.test(navigator.language || '') ? 'ar' : 'en';
};

let nextId = 1;
const makeId = () => `${Date.now()}-${nextId++}`;

const ChatWidget = () => {
    const location = useLocation();
    const uid = useId();
    const saved = useRef(loadSaved()).current;

    const [open, setOpen] = useState(false);
    const [lang, setLang] = useState(() => saved?.lang || defaultLang());
    const [messages, setMessages] = useState(() => saved?.messages || []);
    const [context, setContext] = useState(() => saved?.context || {});
    const [input, setInput] = useState('');
    const [pending, setPending] = useState(false);
    const [notice, setNotice] = useState('');

    const listRef = useRef(null);
    const inputRef = useRef(null);
    const launcherRef = useRef(null);
    const t = UI[lang];

    // Persist the conversation for this browser tab (survives navigation + reload)
    useEffect(() => {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, messages: messages.slice(-40), context }));
        } catch {
            // storage full / unavailable: chat still works in memory
        }
    }, [lang, messages, context]);

    useEffect(() => {
        try { localStorage.setItem('assistantLang', lang); } catch { /* ignore */ }
    }, [lang]);

    // Auto-scroll to the newest message
    useEffect(() => {
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [messages, pending, open]);

    const loadWelcome = useCallback(async (welcomeLang) => {
        try {
            const res = await apiFetch(`/api/assistant/welcome?lang=${welcomeLang}`);
            if (!res.ok) throw new Error('welcome failed');
            const data = await res.json();
            setMessages([{ id: makeId(), role: 'bot', ...data }]);
        } catch {
            setMessages([{
                id: makeId(), role: 'bot', lang: welcomeLang, dir: dirOf(welcomeLang),
                text: UI[welcomeLang].error, products: [], suggestions: [], failed: true
            }]);
        }
    }, []);

    // First open: fetch the greeting in the current language
    useEffect(() => {
        if (open && messages.length === 0) loadWelcome(lang);
    }, [open, messages.length, lang, loadWelcome]);

    // Focus management + Escape to close
    useEffect(() => {
        if (!open) return undefined;
        const timer = setTimeout(() => inputRef.current?.focus(), 50);
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setOpen(false);
                launcherRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const send = async (raw) => {
        const text = String(raw ?? '').trim();
        if (!text || pending) return;
        if (text.length > MAX_LEN) {
            setNotice(t.tooLong);
            return;
        }
        setNotice('');
        const typedLang = ARABIC.test(text) ? 'ar' : /[a-z]/i.test(text) ? 'en' : lang;
        const userMsg = { id: makeId(), role: 'user', text, lang: typedLang };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setPending(true);
        try {
            const res = await apiFetch('/api/assistant/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text, lang, context })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Request failed');
            setMessages((prev) => [...prev, { id: makeId(), role: 'bot', ...data }]);
            setContext(data.context || {});
            if (data.lang === 'ar' || data.lang === 'en') setLang(data.lang); // UI follows the conversation
        } catch (err) {
            const replyLang = typedLang;
            setMessages((prev) => [...prev, {
                id: makeId(), role: 'bot', lang: replyLang, dir: dirOf(replyLang),
                text: err.message && err.message !== 'Request failed' && !/fetch/i.test(err.message) ? err.message : UI[replyLang].error,
                products: [], suggestions: [], failed: true, retryText: text
            }]);
        } finally {
            setPending(false);
            inputRef.current?.focus();
        }
    };

    const retry = (msg) => {
        // Drop the failed reply and the user message that triggered it; send() re-adds the message.
        setMessages((prev) => {
            const i = prev.findIndex((m) => m.id === msg.id);
            return prev.filter((m, j) => j !== i && !(j === i - 1 && m.role === 'user'));
        });
        send(msg.retryText);
    };

    const reset = () => {
        setMessages([]);
        setContext({});
        setNotice('');
        loadWelcome(lang);
    };

    const toggleLang = () => {
        const next = lang === 'ar' ? 'en' : 'ar';
        setLang(next);
        // A fresh conversation (only the greeting so far) restarts in the chosen language
        if (messages.length <= 1) {
            setMessages([]);
            setContext({});
            loadWelcome(next);
        }
    };

    const handleKeyDown = (e) => {
        // isComposing: don't send while an IME (e.g. Arabic keyboard) is mid-composition
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send(input);
        }
    };

    if (location.pathname.startsWith('/chat')) return null; // customer <-> staff chat page has its own UI

    const lastBot = [...messages].reverse().find((m) => m.role === 'bot');
    const uiDir = dirOf(lang);

    return (
        <>
            {/* Launcher */}
            <button
                ref={launcherRef}
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-controls={`${uid}-panel`}
                aria-label={open ? t.close : t.open}
                className={`chat-launcher fixed z-[60] bottom-5 right-5 sm:bottom-6 sm:right-6 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl transition-all duration-300 ${open ? 'max-sm:hidden rotate-90' : ''}`}
            >
                {open ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
                {!open && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-neutral-950" aria-hidden="true" />}
            </button>

            {/* Panel */}
            {open && (
                <section
                    id={`${uid}-panel`}
                    role="dialog"
                    aria-label={t.title}
                    dir={uiDir}
                    lang={lang}
                    className="chat-panel fixed z-[60] inset-x-0 bottom-0 h-[88dvh] rounded-t-3xl sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-[390px] sm:h-[600px] sm:max-h-[calc(100dvh-8rem)] sm:rounded-3xl flex flex-col overflow-hidden animate-fade-in-up"
                >
                    {/* Header */}
                    <header className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-neutral-950/60">
                        <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center font-mono-tech text-white text-sm flex-shrink-0" aria-hidden="true">&gt;_</div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-bold text-white truncate">{t.title}</h2>
                            <p className="text-[11px] text-emerald-300 truncate flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" /> {t.status}
                            </p>
                        </div>
                        <button type="button" onClick={toggleLang} className="chat-icon-btn !w-auto px-2.5 gap-1.5 text-xs font-semibold" aria-label={t.switchLabel} title={t.switchLabel}>
                            <Languages className="w-4 h-4" />
                            <span lang={lang === 'ar' ? 'en' : 'ar'}>{t.switchTo}</span>
                        </button>
                        <button type="button" onClick={reset} className="chat-icon-btn" aria-label={t.reset} title={t.reset}>
                            <RotateCcw className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => { setOpen(false); launcherRef.current?.focus(); }} className="chat-icon-btn" aria-label={t.close} title={t.close}>
                            <X className="w-4 h-4" />
                        </button>
                    </header>

                    {/* Messages */}
                    <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4" aria-live="polite" aria-relevant="additions">
                        {messages.map((m) => (
                            <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div
                                    dir={m.role === 'user' ? 'auto' : m.dir || dirOf(m.lang)}
                                    lang={m.lang}
                                    className={`chat-bubble max-w-[88%] px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line break-words ${m.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-bot'} ${m.failed ? 'chat-bubble-error' : ''}`}
                                >
                                    {m.text}
                                    {m.failed && m.retryText && (
                                        <button type="button" onClick={() => retry(m)} className="block mt-2 text-xs font-semibold underline underline-offset-2">
                                            {UI[m.lang === 'ar' ? 'ar' : 'en'].retry}
                                        </button>
                                    )}
                                </div>

                                {m.role === 'bot' && m.products?.length > 0 && (
                                    <div dir={m.dir} className="mt-2 w-full flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                        {m.products.map((p) => {
                                            const pl = UI[m.lang === 'ar' ? 'ar' : 'en'];
                                            return (
                                                <Link
                                                    key={p.id}
                                                    to={`/product/${p.id}`}
                                                    onClick={() => { if (window.innerWidth < 640) setOpen(false); }}
                                                    className="chat-product flex-shrink-0 w-[150px] rounded-2xl overflow-hidden"
                                                >
                                                    <ProductImage src={p.image} alt={p.name} className="h-24 w-full" />
                                                    <div className="p-2.5 space-y-0.5">
                                                        <p dir="ltr" className="text-xs font-semibold text-white line-clamp-1 text-start">{p.name}</p>
                                                        <p className="text-xs font-mono-tech text-brand-300">
                                                            <bdi>{Number(p.price).toLocaleString('en-US')}</bdi> {pl.currency}
                                                        </p>
                                                        <p className={`text-[10px] ${p.stock > 0 ? 'text-neutral-400' : 'text-red-400'}`}>
                                                            {p.stock > 0 ? `${pl.view} →` : pl.out}
                                                        </p>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        ))}

                        {pending && (
                            <div className="flex items-start" role="status" aria-label={t.typing}>
                                <div className="chat-bubble chat-bubble-bot px-4 py-3 flex gap-1.5" aria-hidden="true">
                                    <span className="chat-dot" /><span className="chat-dot" /><span className="chat-dot" />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Quick replies */}
                    {!pending && lastBot?.suggestions?.length > 0 && (
                        <div dir={lastBot.dir || uiDir} className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
                            {lastBot.suggestions.map((s) => (
                                <button key={s} type="button" onClick={() => send(s)} lang={lastBot.lang} className="chat-chip flex-shrink-0">
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Composer */}
                    <form
                        onSubmit={(e) => { e.preventDefault(); send(input); }}
                        className="border-t border-white/10 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-neutral-950/60"
                    >
                        {notice && <p role="alert" className="px-1 pb-2 text-xs text-amber-300">{notice}</p>}
                        <div className="flex items-end gap-2">
                            <label htmlFor={`${uid}-input`} className="sr-only">{t.placeholder}</label>
                            <textarea
                                id={`${uid}-input`}
                                ref={inputRef}
                                rows={1}
                                dir="auto"
                                value={input}
                                maxLength={MAX_LEN}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={t.placeholder}
                                className="chat-input flex-1 resize-none max-h-28 rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <button
                                type="submit"
                                disabled={pending || !input.trim()}
                                className="w-11 h-11 flex-shrink-0 rounded-xl gradient-primary text-white flex items-center justify-center disabled:opacity-40 transition"
                                aria-label={t.send}
                            >
                                <Send className={`w-4 h-4 ${uiDir === 'rtl' ? '-scale-x-100' : ''}`} />
                            </button>
                        </div>
                        <p className="pt-2 px-1 text-[10px] text-neutral-500">{t.disclaimer}</p>
                    </form>
                </section>
            )}
        </>
    );
};

export default ChatWidget;
