// Post-build step for the GitHub Pages build only (GITHUB_PAGES=true). No-op otherwise.
//
// GitHub Pages has no backend, so this adds what the static storefront needs to client/dist:
//   demo/catalog.json   public catalog from server/src/config/seedData.js (whitelisted, customer-facing fields only)
//   demo/assistant.js   the storefront assistant as an ES module (from server/src/chatbot/assistant.js)
//   catalog/...         the product and category images the catalog references
//   404.html            copy of index.html so deep links like /shop or /product/3 load the app

import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.GITHUB_PAGES !== 'true') process.exit(0);

const here = dirname(fileURLToPath(import.meta.url));
const client = resolve(here, '..');
const server = resolve(client, '../server');
const dist = join(client, 'dist');
const require = createRequire(import.meta.url);

const fail = (msg) => {
    console.error(`[pages] ${msg}`);
    process.exit(1);
};
const write = (rel, content) => {
    const file = join(dist, rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
};

if (!existsSync(join(dist, 'index.html'))) fail('client/dist/index.html is missing: run vite build first');

// 1. Public catalog. Every field is listed explicitly so nothing else from the seed file can leak.
const seed = require(join(server, 'src/config/seedData.js'));
const categories = seed.categories.map(({ name, image }) => ({ name, image }));
const products = seed.products.map((p, i) => ({
    id: i + 1,
    name: p.name,
    price: p.price,
    category: p.category,
    image: p.image,
    description: p.description,
    tags: p.tags || [],
    specs: p.specs || {},
    stock: p.stock ?? 0,
    rating: 0,
    rating_count: 0
}));
write('demo/catalog.json', JSON.stringify({ categories, products }));

// 2. Images referenced by the catalog (served from server/public/catalog by Express).
const images = new Set([...categories, ...products].map((x) => x.image).filter((src) => src?.startsWith('/catalog/')));
images.add('/catalog/photos/CREDITS.md');
for (const src of images) {
    const from = join(server, 'public', src);
    if (!existsSync(from)) fail(`missing image ${src}`);
    mkdirSync(dirname(join(dist, src)), { recursive: true });
    copyFileSync(from, join(dist, src));
}

// 3. The assistant is plain CommonJS with no imports; turn its export line into an ES export.
const source = readFileSync(join(server, 'src/chatbot/assistant.js'), 'utf8');
const exportLine = /^module\.exports\s*=\s*\{([^}]*)\};?\s*$/m;
if (!exportLine.test(source) || /\brequire\(/.test(source)) fail('assistant.js shape changed: update build-pages-data.mjs');
write('demo/assistant.js', source.replace(exportLine, 'export {$1};'));

// 4. SPA fallback for deep links.
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));

console.log(`[pages] wrote demo/catalog.json (${products.length} products, ${categories.length} categories), ${images.size} catalog files, demo/assistant.js, 404.html`);
