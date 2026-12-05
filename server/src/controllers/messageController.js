const Message = require('../models/messageModel');
const User = require('../models/userModel');

const normalizeBody = (body) => String(body || '').trim();

const normalizeMessageInput = (req) => {
    const body = normalizeBody(req.body.body);
    const image = req.file ? `/uploads/${req.file.filename}` : '';
    return { body, image };
};

exports.getWithAdmin = async (req, res) => {
    try {
        const admin = await User.getFirstAdmin();
        if (!admin) {
            return res.status(404).json({ error: 'Admin not found' });
        }
        const messages = await Message.getConversation(req.user.id, admin.id);
        res.json({ admin, messages });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.sendToAdmin = async (req, res) => {
    try {
        const admin = await User.getFirstAdmin();
        if (!admin) {
            return res.status(404).json({ error: 'Admin not found' });
        }
        const { body, image } = normalizeMessageInput(req);
        if (!body && !image) {
            return res.status(400).json({ error: 'Message or image is required' });
        }
        if (body.length > 2000) {
            return res.status(400).json({ error: 'Message too long' });
        }
        await Message.create({ sender_id: req.user.id, receiver_id: admin.id, body, image });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getWithUser = async (req, res) => {
    try {
        const userId = Number(req.params.id);
        if (!Number.isInteger(userId)) {
            return res.status(400).json({ error: 'Invalid user id' });
        }
        const messages = await Message.getConversation(req.user.id, userId);
        res.json({ messages });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.sendToUser = async (req, res) => {
    try {
        const userId = Number(req.params.id);
        if (!Number.isInteger(userId)) {
            return res.status(400).json({ error: 'Invalid user id' });
        }
        const { body, image } = normalizeMessageInput(req);
        if (!body && !image) {
            return res.status(400).json({ error: 'Message or image is required' });
        }
        if (body.length > 2000) {
            return res.status(400).json({ error: 'Message too long' });
        }
        await Message.create({ sender_id: req.user.id, receiver_id: userId, body, image });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
