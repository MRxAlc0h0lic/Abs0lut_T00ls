const Order = require('../models/orderModel');
const Product = require('../models/productModel');
const fs = require('fs');
const path = require('path');
const { LOG_DIR } = require('../config/env');

const FREE_SHIPPING_THRESHOLD = 500;
const SHIPPING_FEE = 50;

const logOrder = (msg) => {
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });
        fs.appendFileSync(path.join(LOG_DIR, 'orders.log'), `[${new Date().toISOString()}] ${msg}\n`);
    } catch (err) {
        console.error('Could not write order log:', err.message);
    }
};

exports.createOrder = async (req, res) => {
    try {
        const { customer, items, user_id } = req.body;
        if (!customer || !customer.name || !customer.phone || !customer.address) {
            return res.status(400).json({ error: 'Customer name, phone, and address are required' });
        }
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Order items are required' });
        }

        // Rebuild the order from the database so prices and stock can't be tampered with
        const lines = [];
        for (const item of items) {
            const quantity = Math.floor(Number(item.quantity));
            if (!Number.isFinite(quantity) || quantity < 1) {
                return res.status(400).json({ error: 'Invalid item quantity' });
            }
            const product = await Product.getById(item.id);
            if (!product) {
                return res.status(400).json({ error: `A product in your cart no longer exists (id ${item.id})` });
            }
            if (product.stock < quantity) {
                return res.status(409).json({
                    error: product.stock > 0
                        ? `Only ${product.stock} unit(s) of ${product.name} left in stock`
                        : `${product.name} is out of stock`
                });
            }
            lines.push({ product, quantity });
        }

        const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
        const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
        const total = subtotal + shipping;

        const orderItems = lines.map(({ product, quantity }) => ({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity
        }));

        const orderId = `ABS-${Date.now()}`;
        const finalUserId = req.user && req.user.id ? req.user.id : (user_id || null);
        await Order.create({ id: orderId, user_id: finalUserId, customer, items: orderItems, total });

        for (const { product, quantity } of lines) {
            await Product.adjustStock(product.id, -quantity);
        }

        logOrder(`NEW ORDER ${orderId} | Customer: ${customer.name} | Total: ${total} EGP`);
        res.json({ success: true, orderId, total });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getMyOrders = async (req, res) => {
    try {
        res.json(await Order.getByUserId(req.user.id));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getOrders = async (req, res) => { // Admin only
    try {
        const orders = await Order.getAll();
        const count = await Order.count();
        const revenue = await Order.totalRevenue();
        res.json({ orders, count, revenue });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const allowed = new Set(['pending', 'completed', 'cancelled']);
        if (!allowed.has(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        await Order.updateStatus(req.params.id, status);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteOrder = async (req, res) => {
    try {
        await Order.deleteById(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
