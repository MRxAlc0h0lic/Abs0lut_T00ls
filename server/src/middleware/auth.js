const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

const SECRET_KEY = JWT_SECRET;

const readToken = (req) => {
    const header = req.headers['authorization'];
    if (!header) return null;
    const parts = header.split(' ');
    return parts.length === 2 ? parts[1] : parts[0];
};

const authenticate = (req, res, next) => {
    const token = readToken(req);
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
        req.user = jwt.verify(token, SECRET_KEY); // { id, role }
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

const optionalAuthenticate = (req, res, next) => {
    const token = readToken(req);
    if (!token) return next();
    try {
        req.user = jwt.verify(token, SECRET_KEY);
    } catch (err) {
        // ignore invalid tokens for optional auth
    }
    next();
};

const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') return next();
    res.status(403).json({ error: 'Admin access required' });
};

module.exports = { authenticate, optionalAuthenticate, isAdmin, SECRET_KEY };
