const { getDB } = require('../config/db');

const Setting = {
    get: async (key) => {
        const db = getDB();
        return await db.get('SELECT value FROM settings WHERE key = ?', [key]);
    },

    set: async (key, value) => {
        const db = getDB();
        const existing = await db.get('SELECT key FROM settings WHERE key = ?', [key]);
        if (existing) {
            await db.run(
                'UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?',
                [value, key]
            );
        } else {
            await db.run(
                'INSERT INTO settings (key, value) VALUES (?, ?)',
                [key, value]
            );
        }
    }
};

module.exports = Setting;
