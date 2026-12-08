const express = require('express');
const rateLimit = require('express-rate-limit');
const Product = require('../models/productModel');
const assistant = require('../chatbot/assistant');

const router = express.Router();

// The assistant is public, so give it its own tighter limit on top of the global /api one.
router.use(rateLimit({
    windowMs: 60 * 1000,
    max: 40,
    message: { error: 'Too many messages, please slow down.' }
}));

const MAX_MESSAGE_LENGTH = 500;

router.get('/welcome', (req, res) => {
    res.json(assistant.welcome(req.query.lang === 'ar' ? 'ar' : 'en'));
});

router.post('/chat', async (req, res) => {
    try {
        const { message, lang, context } = req.body || {};
        if (typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({ error: 'Message is required' });
        }
        if (message.length > MAX_MESSAGE_LENGTH) {
            return res.status(400).json({ error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters)` });
        }
        const safeContext = {
            lastProductIds: Array.isArray(context?.lastProductIds)
                ? context.lastProductIds.slice(0, 8).map(Number).filter(Number.isInteger)
                : []
        };
        const products = await Product.getAll();
        res.json(assistant.reply(message, {
            products,
            lang: lang === 'ar' ? 'ar' : 'en',
            context: safeContext
        }));
    } catch (err) {
        console.error('[assistant]', err);
        res.status(500).json({ error: 'The assistant is unavailable right now.' });
    }
});

module.exports = router;
