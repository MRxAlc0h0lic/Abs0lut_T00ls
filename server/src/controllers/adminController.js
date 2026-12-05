const Order = require('../models/orderModel');
const Product = require('../models/productModel');
const User = require('../models/userModel');

// Admin login is handled by authController.login (see routes/adminRoutes.js);
// the admin account lives in the users table (seeded in config/db.js).

exports.getStats = async (req, res) => {
    try {
        const totalOrders = await Order.count();
        const totalRevenue = await Order.totalRevenue();
        const recentOrders = await Order.getAll(15);
        const products = await Product.getAll();

        res.json({
            totalOrders,
            totalRevenue,
            recentOrders,
            products
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getUsers = async (req, res) => {
    try {
        const users = await User.getAll();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        if (!Number.isInteger(targetId)) {
            return res.status(400).json({ error: 'Invalid user id' });
        }
        if (req.user && Number(req.user.id) === targetId) {
            return res.status(400).json({ error: 'You cannot delete your own account' });
        }

        await User.deleteById(targetId);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updateUserRole = async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        if (!Number.isInteger(targetId)) {
            return res.status(400).json({ error: 'Invalid user id' });
        }
        const role = String(req.body.role || '').trim();
        if (!['admin', 'customer'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }
        if (req.user && Number(req.user.id) === targetId) {
            return res.status(400).json({ error: 'You cannot change your own role' });
        }

        await User.updateRole(targetId, role);
        res.json({ success: true, role });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
