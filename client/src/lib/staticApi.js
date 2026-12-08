// Read-only stand-in for the Express API, used only by the GitHub Pages build (no backend there).
// Data comes from demo/catalog.json, generated at build time from server/src/config/seedData.js
// with public, customer-facing fields only. The storefront assistant runs in the browser from
// demo/assistant.js (a copy of server/src/chatbot/assistant.js).

import { publicUrl } from './api.js';

const NEEDS_SERVER =
    'This is the static preview of Abs0lut T00ls on GitHub Pages. Sign-in, checkout, ratings, messages ' +
    'and admin tools need the store server (Express + SQLite). See the README to run it.';

let catalogPromise;
const loadCatalog = () => {
    catalogPromise ??= fetch(publicUrl('demo/catalog.json')).then((res) => {
        if (!res.ok) throw new Error(`catalog.json: HTTP ${res.status}`);
        return res.json();
    });
    catalogPromise.catch(() => { catalogPromise = undefined; }); // allow a retry after a failure
    return catalogPromise;
};

let assistantPromise;
const loadAssistant = () => {
    assistantPromise ??= import(/* @vite-ignore */ publicUrl('demo/assistant.js'));
    assistantPromise.catch(() => { assistantPromise = undefined; });
    return assistantPromise;
};

const json = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

// Same filters and ordering as productModel.getAll on the server.
const listProducts = (products, params) => {
    let list = products;
    const category = (params.get('category') || '').trim().toLowerCase();
    if (category && category !== 'all') list = list.filter((p) => p.category === category);
    const search = (params.get('search') || '').trim().toLowerCase();
    if (search) {
        list = list.filter((p) =>
            [p.name, p.description, JSON.stringify(p.tags || [])].some((v) => String(v).toLowerCase().includes(search))
        );
    }
    const sort = params.get('sort');
    if (sort === 'price-low') return [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-high') return [...list].sort((a, b) => b.price - a.price);
    return [...list].sort((a, b) => b.id - a.id);
};

export const staticFetch = async (path, options = {}) => {
    const method = String(options.method || 'GET').toUpperCase();
    const url = new URL(path, 'http://static.local');
    const route = url.pathname.replace(/\/+$/, '');

    try {
        if (method === 'GET') {
            if (route === '/api/products') {
                const { products } = await loadCatalog();
                return json(listProducts(products, url.searchParams));
            }
            const one = route.match(/^\/api\/products\/(\d+)$/);
            if (one) {
                const { products } = await loadCatalog();
                const product = products.find((p) => p.id === Number(one[1]));
                return product ? json(product) : json({ error: 'Product not found' }, 404);
            }
            if (route === '/api/categories') {
                const { categories } = await loadCatalog();
                return json([...categories].sort((a, b) => a.name.localeCompare(b.name)));
            }
            if (route === '/api/settings/social-links') {
                return json({ facebook: '', instagram: '', twitter: '' });
            }
            if (route === '/api/assistant/welcome') {
                const assistant = await loadAssistant();
                return json(assistant.welcome(url.searchParams.get('lang') === 'ar' ? 'ar' : 'en'));
            }
        }

        if (method === 'POST' && route === '/api/assistant/chat') {
            let body = {};
            try { body = JSON.parse(options.body || '{}'); } catch { /* invalid JSON */ }
            const message = typeof body.message === 'string' ? body.message : '';
            if (!message.trim()) return json({ error: 'Message is required' }, 400);
            if (message.length > 500) return json({ error: 'Message is too long (max 500 characters)' }, 400);
            const lastProductIds = Array.isArray(body.context?.lastProductIds)
                ? body.context.lastProductIds.slice(0, 8).map(Number).filter(Number.isInteger)
                : [];
            const [assistant, { products }] = await Promise.all([loadAssistant(), loadCatalog()]);
            return json(assistant.reply(message, {
                products,
                lang: body.lang === 'ar' ? 'ar' : 'en',
                context: { lastProductIds }
            }));
        }
    } catch (err) {
        console.error('[static api]', err);
        return json({ error: 'The catalog could not be loaded. Please refresh the page.' }, 500);
    }

    return json({ error: NEEDS_SERVER }, 503);
};
