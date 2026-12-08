# Abs0lut T00ls

Cybersecurity and hardware pentesting gear e-commerce platform (Dual-RF multi-tools, field testing kits, RF test modules).
Full-stack project: **Express + SQLite** backend, **React + Vite + Tailwind** frontend.

**Live storefront (static preview):** https://mrxalc0h0lic.github.io/Abs0lut_T00ls/

## GitHub Pages vs. the full app

GitHub Pages only hosts static files, so it serves the built frontend (`client/dist`), not the
Express + SQLite server. `.github/workflows/deploy-pages.yml` builds and deploys it on every push to
`main` (repository *Settings → Pages → Source* must be **GitHub Actions**).

| On GitHub Pages | Needs `server/` (locally or on a Node host) |
|---|---|
| Home, shop, search, category filters, product pages, photos, prices | Sign-in / registration, profile |
| Cart and wishlist (saved in the browser) | Checkout and orders |
| Storefront assistant (English + Arabic, runs in the browser) | Ratings, customer messages |
| | Admin dashboard and product editing |

The Pages build (`GITHUB_PAGES=true npm run build` in `client/`) uses the base path
`/Abs0lut_T00ls/` and a read-only catalog generated from `server/src/config/seedData.js`
(public fields only). Server-only actions show a short "needs the store server" message.
To connect the Pages site to a hosted API instead, set a repository variable `VITE_API_BASE_URL`
(for example `https://api.example.com`) and add the Pages origin to that server's `CORS_ORIGINS`.

## Quick start

```bash
# 1. Backend (terminal 1)
cd server
cp .env.example .env        # first time only
npm install
npm run dev                 # http://localhost:3000  (creates DB, seeds catalog + admin)

# 2. Frontend (terminal 2)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Or run both with one command from the project root: `./start.sh`

## Admin access

| Field    | Value   |
|----------|---------|
| URL      | http://localhost:5173/login |
| Username | `admin` |
| Password | `admin` |

After signing in as `admin` you are redirected to `/admin/dashboard` (orders, products + stock, categories, users, social links, customer messages).

The admin account is created / re-synced on every server start in development (see `server/src/config/db.js`).
To force-reset it at any time: `cd server && npm run reset-admin`.
**Change the credentials and `JWT_SECRET` in `server/.env` before any real deployment.**

## Configuration (`server/.env`)

| Variable         | Default                                   | Purpose |
|------------------|-------------------------------------------|---------|
| `PORT`           | `3000`                                    | API port |
| `CORS_ORIGINS`   | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `JWT_SECRET`     | dev placeholder                           | JWT signing key |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_EMAIL` | `admin` / `admin` / ... | Seeded admin account |
| `DB_FILE`        | `data/abs0lut_tools.db`                   | SQLite database file |

## Storefront assistant (chatbot)

A floating assistant (bottom-right on every page) answers product, price, specs, stock,
recommendation, shipping and payment questions in **English and Arabic**. Replies render LTR or RTL
per message. It runs entirely on the Express server (`server/src/chatbot/assistant.js`,
`POST /api/assistant/chat`) and reads the live SQLite catalog, so no API key or third-party
service is involved and price edits show up in its answers immediately.

## Editing products in place

Signed in as admin, use **Edit** on any product card, **Edit product** on a product page, or the
**Edit** button in *Admin → Manage Products*. The modal changes the image (upload or URL), title,
description, price, stock and, under *More fields*, category, tags and specs. Only changed fields
are sent (`PATCH /api/products/:id`). Changes are saved to SQLite and every open view updates
without a reload. Uploaded images go to `server/public/uploads`; an upload is deleted
automatically once no product uses it.

## Catalog

The default catalog is in `server/src/config/seedData.js`. It holds customer-facing data only:
name, description, specs, retail price (EGP), stock and image. Product photos live in
`server/public/catalog/photos/` (served at `/catalog/photos/...`, 900x1200, 3:4); see
`CREDITS.md` there for the one third-party photo (CC BY-SA 2.0).

When `CATALOG_VERSION` changes, the next server start migrates an existing database once, in a
single transaction. Products are rewritten in place (same id), and retired seed products are removed.
Products you created yourself are never touched, and later admin edits are never overwritten.

## Useful commands

```bash
cd server
npm run seed          # init DB, seed catalog (only if empty) and sync the admin user
npm run reset-admin   # reset admin to the .env credentials
npm test              # assistant test suite (English + Arabic cases)
# To start from a clean catalog: stop the server, delete server/data/abs0lut_tools.db, start again.

cd client
npm run lint
npm run build         # production build to client/dist (served by Express in production)
GITHUB_PAGES=true npm run build   # the GitHub Pages variant (what the workflow runs)
```

Production: build the client, then run the server with `NODE_ENV=production npm start`
(Express serves `client/dist`).

## Project layout

```
server/   Express API (routes, controllers, models, SQLite config + seed data, uploads, catalog art)
client/   React app (pages, components, contexts, Tailwind theme in src/index.css)
```

## Responsible use

Signal-interference hardware in the catalog is listed for authorized, shielded-lab testing and education only.
Operating jamming equipment elsewhere is illegal in most countries, including Egypt.
