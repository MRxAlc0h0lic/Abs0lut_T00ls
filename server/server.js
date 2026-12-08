const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const env = require('./src/config/env');
const { initDB } = require('./src/config/db');

const productRoutes = require('./src/routes/productRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const userRoutes = require('./src/routes/userRoutes');
const categoryRoutes = require('./src/routes/categoryRoutes');
const settingsRoutes = require('./src/routes/settingsRoutes');
const messageRoutes = require('./src/routes/messageRoutes');
const assistantRoutes = require('./src/routes/assistantRoutes');

const app = express();

// Security
app.use(helmet({
    contentSecurityPolicy: false, // keep dev simple (images, Vite HMR)
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: { message: 'Too many requests, please try again later.' }
}));

// CORS: only the configured frontend origins (plus tools without an Origin header, e.g. curl)
app.use(cors({
    origin: (origin, cb) => {
        if (!origin || env.CORS_ORIGINS.includes(origin)) return cb(null, true);
        const err = new Error(`Origin ${origin} not allowed by CORS`);
        err.status = 403;
        return cb(err);
    },
    credentials: true
}));

app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));

// Static files: user uploads and the built-in product catalog art
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use('/catalog', express.static(path.join(__dirname, 'public/catalog')));

// API routes
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', store: 'Abs0lut T00ls' }));

// Root route for the API server
app.get('/', (req, res) => {
    res.send(`
        <h1>Abs0lut T00ls API</h1>
        <p>Backend is running successfully.</p>
        <p>Frontend (dev): <a href="http://localhost:5173">http://localhost:5173</a></p>
    `);
});

// Serve the built React app in production
if (env.NODE_ENV === 'production') {
    const dist = path.join(__dirname, '../client/dist');
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Error handler (multer errors, CORS rejections, etc.)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    let status = err.status || (err.message && err.message.includes('Only images') ? 400 : 500);
    if (err.code === 'LIMIT_FILE_SIZE') {
        status = 400;
        err.message = 'Image is too large (max 5 MB)';
    }
    res.status(status).json({ error: err.message || 'Server error' });
});

initDB()
    .then(() => {
        app.listen(env.PORT, () => console.log(`[server] Abs0lut T00ls API: http://localhost:${env.PORT}`));
    })
    .catch((err) => {
        console.error('[server] Failed to initialize database:', err);
        process.exit(1);
    });
