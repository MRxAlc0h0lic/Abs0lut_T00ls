const { getDB } = require('../config/db');

const Category = {
    getAll: async () => {
        const db = getDB();
        return await db.all('SELECT * FROM categories ORDER BY name ASC');
    },

    create: async ({ name, image }) => {
        const db = getDB();
        const result = await db.run(
            'INSERT INTO categories (name, image) VALUES (?, ?)',
            [name, image || null]
        );
        return result.lastID;
    },

    delete: async (id) => {
        const db = getDB();
        await db.run('DELETE FROM categories WHERE id = ?', [id]);
    },

    findByName: async (name) => {
        const db = getDB();
        return await db.get('SELECT * FROM categories WHERE name = ?', [name]);
    }
};

module.exports = Category;
