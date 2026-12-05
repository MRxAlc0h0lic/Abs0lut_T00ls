const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const env = require('./env');
const seed = require('./seedData');

let db;

const ensureColumn = async (table, column, definition) => {
    const columns = await db.all(`PRAGMA table_info(${table})`);
    if (!columns.some((col) => col.name === column)) {
        await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
};

// Creates the admin account if missing, otherwise re-syncs its password and role,
// so `admin` / `admin` always works for local development and demos.
const ensureAdmin = async () => {
    const hash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
    const existing = await db.get('SELECT id FROM users WHERE username = ?', [env.ADMIN_USERNAME]);
    if (existing) {
        // In production never overwrite an existing admin password.
        if (env.NODE_ENV === 'production') return 'kept';
        await db.run(
            "UPDATE users SET password = ?, role = 'admin' WHERE id = ?",
            [hash, existing.id]
        );
        return 'synced';
    }
    const emailTaken = await db.get('SELECT id FROM users WHERE email = ?', [env.ADMIN_EMAIL]);
    await db.run(
        "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, 'admin')",
        [env.ADMIN_USERNAME, emailTaken ? null : env.ADMIN_EMAIL, hash]
    );
    return 'created';
};

const seedCatalog = async () => {
    for (const c of seed.categories) {
        await db.run('INSERT OR IGNORE INTO categories (name, image) VALUES (?, ?)', [c.name, c.image]);
    }
    const { count } = await db.get('SELECT COUNT(*) AS count FROM products');
    if (count > 0) return false;
    for (const p of seed.products) {
        await db.run(
            `INSERT INTO products (name, price, category, image, description, tags, rating, rating_count, stock, specs)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                p.name, p.price, p.category, p.image, p.description,
                JSON.stringify(p.tags || []), p.rating || 0, p.rating_count || 0,
                p.stock ?? 0, JSON.stringify(p.specs || {})
            ]
        );
    }
    return true;
};

const initDB = async () => {
    fs.mkdirSync(path.dirname(env.DB_FILE), { recursive: true });
    fs.mkdirSync(env.LOG_DIR, { recursive: true });

    db = await open({ filename: env.DB_FILE, driver: sqlite3.Database });
    await db.exec('PRAGMA foreign_keys = ON;');

    await db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            category TEXT NOT NULL,
            image TEXT,
            description TEXT,
            tags TEXT,
            rating REAL DEFAULT 0,
            rating_count INTEGER DEFAULT 0,
            stock INTEGER DEFAULT 0,
            specs TEXT
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE,
            phone TEXT,
            profile_image TEXT,
            password TEXT NOT NULL,
            reset_token TEXT,
            reset_token_expires INTEGER,
            role TEXT DEFAULT 'customer',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            user_id INTEGER,
            customer_name TEXT,
            customer_phone TEXT,
            customer_address TEXT,
            total REAL,
            items TEXT,
            status TEXT DEFAULT 'pending',
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            image TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS product_ratings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            user_id INTEGER,
            rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(product_id, user_id),
            FOREIGN KEY(product_id) REFERENCES products(id),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS chat_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            receiver_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            image TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            read INTEGER DEFAULT 0,
            FOREIGN KEY(sender_id) REFERENCES users(id),
            FOREIGN KEY(receiver_id) REFERENCES users(id)
        );
    `);

    // Lightweight migrations for databases created by older versions
    await ensureColumn('products', 'rating_count', 'INTEGER DEFAULT 0');
    await ensureColumn('products', 'stock', 'INTEGER DEFAULT 0');
    await ensureColumn('products', 'specs', 'TEXT');
    await ensureColumn('categories', 'image', 'TEXT');
    await ensureColumn('users', 'phone', 'TEXT');
    await ensureColumn('users', 'profile_image', 'TEXT');
    await ensureColumn('users', 'reset_token', 'TEXT');
    await ensureColumn('users', 'reset_token_expires', 'INTEGER');
    await ensureColumn('chat_messages', 'image', 'TEXT');

    const socialRow = await db.get('SELECT value FROM settings WHERE key = ?', ['social_links']);
    if (!socialRow) {
        await db.run('INSERT INTO settings (key, value) VALUES (?, ?)', [
            'social_links',
            JSON.stringify({ facebook: '', instagram: '', twitter: '' })
        ]);
    }

    const seeded = await seedCatalog();
    const adminState = await ensureAdmin();

    console.log(`[db] ${env.DB_FILE}`);
    if (seeded) console.log('[db] Catalog seeded: Abs0lut T00ls products and categories');
    console.log(`[db] Admin account ${adminState}: ${env.ADMIN_USERNAME} / ${env.ADMIN_PASSWORD}`);
    return db;
};

const getDB = () => {
    if (!db) throw new Error('Database not initialized!');
    return db;
};

module.exports = { initDB, getDB };
