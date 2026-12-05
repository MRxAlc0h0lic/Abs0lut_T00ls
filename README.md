# Abs0lut T00ls

Cybersecurity and hardware pentesting gear e-commerce platform (Flipper Zero, NRF modules, RF test hardware).
Full-stack project: **Express + SQLite** backend, **React + Vite + Tailwind** frontend.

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

## Useful commands

```bash
cd server
npm run seed          # init DB, seed catalog (only if empty) and sync the admin user
npm run reset-admin   # reset admin to the .env credentials
# To start from a clean catalog: stop the server, delete server/data/abs0lut_tools.db, start again.

cd client
npm run build         # production build to client/dist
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
