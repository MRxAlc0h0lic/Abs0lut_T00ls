// Usage: npm run reset-admin
// Forces the admin account back to ADMIN_USERNAME / ADMIN_PASSWORD from .env (default admin / admin).
process.env.NODE_ENV = 'development';
const { initDB } = require('../src/config/db');

initDB()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('Reset failed:', err);
        process.exit(1);
    });
