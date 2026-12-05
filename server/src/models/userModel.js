const { getDB } = require('../config/db');
const bcrypt = require('bcryptjs');

const User = {
    create: async (userData) => {
        const db = getDB();
        const { username, email, phone, password, role } = userData;
        const hashedPassword = await bcrypt.hash(password, 10);

        try {
            const result = await db.run(
                'INSERT INTO users (username, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
                [username, email, phone || null, hashedPassword, role || 'customer']
            );
            return result.lastID;
        } catch (err) {
            throw new Error('Username or email already exists');
        }
    },

    findByUsername: async (username) => {
        const db = getDB();
        return await db.get('SELECT * FROM users WHERE username = ?', [username]);
    },

    findByEmail: async (email) => {
        const db = getDB();
        return await db.get('SELECT * FROM users WHERE email = ?', [email]);
    },

    findById: async (id) => {
        const db = getDB();
        return await db.get('SELECT id, username, email, phone, profile_image, role, created_at FROM users WHERE id = ?', [id]);
    },

    findByIdWithPassword: async (id) => {
        const db = getDB();
        return await db.get('SELECT * FROM users WHERE id = ?', [id]);
    },

    getAll: async () => {
        const db = getDB();
        return await db.all('SELECT id, username, email, phone, profile_image, role, created_at FROM users ORDER BY id DESC');
    },

    verifyPassword: async (user, password) => {
        return await bcrypt.compare(password, user.password);
    },

    setResetToken: async (userId, token, expiresAt) => {
        const db = getDB();
        await db.run(
            'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
            [token, expiresAt, userId]
        );
    },

    findByResetToken: async (token) => {
        const db = getDB();
        return await db.get('SELECT * FROM users WHERE reset_token = ?', [token]);
    },

    updatePasswordById: async (userId, newPassword) => {
        const db = getDB();
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db.run(
            'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
            [hashedPassword, userId]
        );
    },

    updateProfileImage: async (userId, imagePath) => {
        const db = getDB();
        await db.run('UPDATE users SET profile_image = ? WHERE id = ?', [imagePath, userId]);
    },

    updateProfile: async (userId, updates) => {
        const db = getDB();
        const fields = [];
        const params = [];
        const allowed = ['username', 'email', 'phone', 'profile_image'];

        for (const key of allowed) {
            if (updates[key] !== undefined) {
                fields.push(`${key} = ?`);
                params.push(updates[key]);
            }
        }

        if (!fields.length) return 0;
        params.push(userId);
        const result = await db.run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
        return result.changes;
    },

    deleteById: async (userId) => {
        const db = getDB();
        await db.run('UPDATE orders SET user_id = NULL WHERE user_id = ?', [userId]);
        await db.run('DELETE FROM product_ratings WHERE user_id = ?', [userId]);
        await db.run('DELETE FROM users WHERE id = ?', [userId]);
    },

    updateRole: async (userId, role) => {
        const db = getDB();
        await db.run('UPDATE users SET role = ? WHERE id = ?', [role, userId]);
    },

    getFirstAdmin: async () => {
        const db = getDB();
        return await db.get('SELECT id, username, email FROM users WHERE role = ? ORDER BY id ASC LIMIT 1', ['admin']);
    }
};

module.exports = User;
