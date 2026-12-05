const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const csv = (value, fallback) =>
    String(value || fallback)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

module.exports = {
    PORT: Number(process.env.PORT) || 3000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    JWT_SECRET: process.env.JWT_SECRET || 'abs0lut_t00ls_dev_secret_change_me',
    CORS_ORIGINS: csv(process.env.CORS_ORIGINS, 'http://localhost:5173,http://127.0.0.1:5173'),
    ADMIN_USERNAME: process.env.ADMIN_USERNAME || 'admin',
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'admin',
    ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@abs0lut-t00ls.local',
    DB_FILE: path.resolve(__dirname, '../..', process.env.DB_FILE || 'data/abs0lut_tools.db'),
    LOG_DIR: path.resolve(__dirname, '../../data')
};
