const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { SECRET_KEY } = require('../middleware/auth');
const User = require('../models/userModel');

exports.register = async (req, res) => {
    try {
        const { username, email, phone, password, role } = req.body;
        // Simple validation
        if (!username || !password || !email) {
            return res.status(400).json({ error: 'Username, email, and password required' });
        }
        if (!String(email).includes('@')) {
            return res.status(400).json({ error: 'Valid email required' });
        }
        const phoneValue = phone ? String(phone).trim() : '';
        if (phoneValue && phoneValue.length < 6) {
            return res.status(400).json({ error: 'Valid phone required' });
        }

        // Prevent creating admins via public API (optional safety)
        const safeRole = role === 'admin' ? 'customer' : (role || 'customer');

        const userId = await User.create({ username, email, phone: phoneValue, password, role: safeRole });
        const token = jwt.sign({ id: userId, role: safeRole }, SECRET_KEY, { expiresIn: '24h' });

        res.status(201).json({ success: true, token, role: safeRole, username, id: userId });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.login = async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const identifier = String(username || email || '').trim();
        if (!identifier || !password) {
            return res.status(400).json({ error: 'Username/email and password required' });
        }

        let user = await User.findByUsername(identifier);
        if (!user && identifier.includes('@')) {
            user = await User.findByEmail(identifier);
        }

        if (!user || !(await User.verifyPassword(user, password))) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, role: user.role }, SECRET_KEY, { expiresIn: '24h' });
        res.json({ success: true, token, role: user.role, username: user.username, id: user.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

        const updates = {};

        // Handle profile image
        if (req.file) {
            updates.profile_image = `/uploads/${req.file.filename}`;
        } else if (req.body && req.body.profile_image) {
            updates.profile_image = String(req.body.profile_image).trim();
        }

        // Handle username update
        if (req.body && req.body.username !== undefined) {
            const username = String(req.body.username).trim();
            if (username.length < 3) {
                return res.status(400).json({ error: 'Username must be at least 3 characters' });
            }
            updates.username = username;
        }

        // Handle email update
        if (req.body && req.body.email !== undefined) {
            const email = String(req.body.email).trim();
            if (email && !email.includes('@')) {
                return res.status(400).json({ error: 'Valid email required' });
            }
            updates.email = email;
        }

        // Handle phone update
        if (req.body && req.body.phone !== undefined) {
            updates.phone = String(req.body.phone).trim() || null;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        await User.updateProfile(req.user.id, updates);
        const updatedUser = await User.findById(req.user.id);
        res.json({ success: true, user: updatedUser });
    } catch (err) {
        if (err.message.includes('UNIQUE constraint')) {
            return res.status(400).json({ error: 'Username or email already taken' });
        }
        res.status(500).json({ error: err.message });
    }
};

exports.changePassword = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current and new password are required' });
        }
        if (String(newPassword).length < 6) {
            return res.status(400).json({ error: 'New password must be at least 6 characters' });
        }

        const user = await User.findByIdWithPassword(req.user.id);
        if (!user || !(await User.verifyPassword(user, currentPassword))) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        await User.updatePasswordById(req.user.id, newPassword);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email || !String(email).includes('@')) {
            return res.status(400).json({ error: 'Valid email required' });
        }

        const user = await User.findByEmail(email);
        if (user) {
            const token = crypto.randomBytes(24).toString('hex');
            const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour
            await User.setResetToken(user.id, token, expiresAt);

            const response = { success: true };
            if (process.env.NODE_ENV !== 'production') {
                response.resetToken = token;
            }
            return res.json(response);
        }

        // Always return success to avoid account enumeration
        return res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;
        if (!token || !password) {
            return res.status(400).json({ error: 'Token and password required' });
        }
        if (String(password).length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        const user = await User.findByResetToken(token);
        if (!user || !user.reset_token_expires || user.reset_token_expires < Date.now()) {
            return res.status(400).json({ error: 'Reset token is invalid or expired' });
        }

        await User.updatePasswordById(user.id, password);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
