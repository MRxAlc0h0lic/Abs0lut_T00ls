// One place that decides where API calls and server-hosted images go.
//
// - Local dev / Express production: relative paths ("/api/...", "/catalog/..."), exactly as before.
// - VITE_API_BASE_URL set at build time: API calls and /catalog + /uploads images go to that backend.
// - GitHub Pages build (GITHUB_PAGES=true, no VITE_API_BASE_URL): there is no backend, so a
//   read-only static catalog answers the public GET routes (see staticApi.js).

const BASE = import.meta.env.BASE_URL || '/'; // "/" locally, "/Abs0lut_T00ls/" on GitHub Pages
const API_ORIGIN = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const STATIC_MODE = import.meta.env.VITE_STATIC_DEMO === 'true' && !API_ORIGIN;

// URL of a file in client/public (logo, placeholder, ...), respecting the deploy base path.
export const publicUrl = (path) => BASE + String(path).replace(/^\/+/, '');

// URL for an image reference stored on a product/category/message ("/catalog/...", "/uploads/...",
// "https://...", "blob:..."). Only site-absolute paths are rewritten.
export const assetUrl = (src) => {
    if (typeof src !== 'string' || !src.startsWith('/') || src.startsWith('//')) return src;
    if (API_ORIGIN && /^\/(catalog|uploads)\//.test(src)) return API_ORIGIN + src;
    if (BASE !== '/' && !src.startsWith(BASE)) return BASE + src.slice(1);
    return src;
};

// Drop-in replacement for fetch() for "/api/..." paths.
export const apiFetch = async (path, options) => {
    if (STATIC_MODE) {
        const { staticFetch } = await import('./staticApi.js');
        return staticFetch(path, options);
    }
    return fetch(API_ORIGIN + path, options);
};
