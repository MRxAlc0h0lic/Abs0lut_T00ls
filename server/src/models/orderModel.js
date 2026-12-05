const { getDB } = require('../config/db');

const Order = {
    create: async (orderData) => {
        const db = getDB();
        const { id, user_id, customer, items, total } = orderData;
        await db.run(
            'INSERT INTO orders (id, user_id, customer_name, customer_phone, customer_address, total, items) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, user_id, customer.name, customer.phone, customer.address, total, JSON.stringify(items)]
        );
        return id;
    },

    getAll: async (limit = 15) => {
        const db = getDB();
        const orders = await db.all('SELECT * FROM orders ORDER BY timestamp DESC LIMIT ?', [limit]);
        return orders.map(o => ({ ...o, items: JSON.parse(o.items || '[]') }));
    },

    getByUserId: async (userId) => {
        const db = getDB();
        const orders = await db.all('SELECT * FROM orders WHERE user_id = ? ORDER BY timestamp DESC', [userId]);
        return orders.map(o => ({ ...o, items: JSON.parse(o.items || '[]') }));
    },

    count: async () => {
        const db = getDB();
        const result = await db.get('SELECT COUNT(*) as count FROM orders');
        return result.count;
    },

    totalRevenue: async () => {
        const db = getDB();
        const result = await db.get("SELECT SUM(total) as total FROM orders WHERE status != 'cancelled'");
        return result.total || 0;
    },

    updateStatus: async (id, status) => {
        const db = getDB();
        await db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    },

    deleteById: async (id) => {
        const db = getDB();
        await db.run('DELETE FROM orders WHERE id = ?', [id]);
    }
};

module.exports = Order;
