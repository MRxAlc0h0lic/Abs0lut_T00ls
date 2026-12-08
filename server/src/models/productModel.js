const { getDB } = require('../config/db');

const parseJson = (value, fallback) => {
    if (!value) return fallback;
    try {
        const parsed = JSON.parse(value);
        return parsed ?? fallback;
    } catch (err) {
        return fallback;
    }
};

const hydrate = (p) => ({
    ...p,
    tags: parseJson(p.tags, []),
    specs: parseJson(p.specs, {}),
    stock: Number(p.stock ?? 0)
});

const Product = {
    getAll: async (filters = {}) => {
        const db = getDB();
        let query = 'SELECT * FROM products WHERE 1=1';
        const params = [];

        if (filters.category && filters.category !== 'all') {
            query += ' AND category = ?';
            params.push(String(filters.category).trim().toLowerCase());
        }
        if (filters.search) {
            query += ' AND (name LIKE ? OR description LIKE ? OR tags LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
        }
        if (filters.sort === 'price-low') query += ' ORDER BY price ASC';
        else if (filters.sort === 'price-high') query += ' ORDER BY price DESC';
        else query += ' ORDER BY id DESC';

        const products = await db.all(query, params);
        return products.map(hydrate);
    },

    getById: async (id) => {
        const db = getDB();
        const product = await db.get('SELECT * FROM products WHERE id = ?', [id]);
        return product ? hydrate(product) : null;
    },

    getCategories: async () => {
        const db = getDB();
        const rows = await db.all('SELECT DISTINCT category FROM products');
        return ['all', ...rows.map((r) => r.category)];
    },

    create: async (productData) => {
        const db = getDB();
        const { name, price, category, image, description, tags, stock, specs } = productData;
        const result = await db.run(
            'INSERT INTO products (name, price, category, image, description, tags, stock, specs) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [name, price, category, image || null, description || '', JSON.stringify(tags || []), stock ?? 0, JSON.stringify(specs || {})]
        );
        return result.lastID;
    },

    update: async (id, updates) => {
        const db = getDB();
        const fields = [];
        const params = [];
        const allowed = ['name', 'price', 'category', 'image', 'description', 'tags', 'rating', 'stock', 'specs'];

        for (const key of allowed) {
            if (updates[key] !== undefined) {
                fields.push(`${key} = ?`);
                if (key === 'tags') params.push(JSON.stringify(updates.tags || []));
                else if (key === 'specs') params.push(JSON.stringify(updates.specs || {}));
                else params.push(updates[key]);
            }
        }

        if (!fields.length) return 0;
        params.push(id);
        const result = await db.run(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, params);
        return result.changes;
    },

    countByImage: async (image) => {
        const db = getDB();
        const row = await db.get('SELECT COUNT(*) AS count FROM products WHERE image = ?', [image]);
        return row ? row.count : 0;
    },

    adjustStock: async (id, delta) => {
        const db = getDB();
        await db.run('UPDATE products SET stock = MAX(0, COALESCE(stock, 0) + ?) WHERE id = ?', [delta, id]);
    },

    rate: async (productId, userId, rating) => {
        const db = getDB();
        const pid = Number(productId);
        const uid = Number(userId);
        const existing = await db.get(
            'SELECT id FROM product_ratings WHERE product_id = ? AND user_id = ?',
            [pid, uid]
        );

        if (existing) {
            await db.run(
                'UPDATE product_ratings SET rating = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?',
                [rating, existing.id]
            );
        } else {
            await db.run(
                'INSERT INTO product_ratings (product_id, user_id, rating) VALUES (?, ?, ?)',
                [pid, uid, rating]
            );
        }

        const stats = await db.get(
            'SELECT AVG(rating) as avg, COUNT(*) as count FROM product_ratings WHERE product_id = ?',
            [pid]
        );
        const average = stats && stats.avg ? Number(stats.avg.toFixed(2)) : 0;
        const count = stats ? stats.count : 0;

        await db.run('UPDATE products SET rating = ?, rating_count = ? WHERE id = ?', [average, count, pid]);
        return { rating: average, rating_count: count };
    },

    delete: async (id) => {
        const db = getDB();
        await db.run('DELETE FROM product_ratings WHERE product_id = ?', [id]);
        await db.run('DELETE FROM products WHERE id = ?', [id]);
    },

    deleteAll: async () => {
        const db = getDB();
        await db.run('DELETE FROM product_ratings');
        await db.run('DELETE FROM products');
    }
};

module.exports = Product;
