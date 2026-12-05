// Usage: npm run seed
// Initializes the database, seeds categories/products if the catalog is empty and (re)creates the admin user.
const { initDB } = require('../src/config/db');

initDB()
    .then(() => {
        console.log('Seed complete.');
        process.exit(0);
    })
    .catch((err) => {
        console.error('Seed failed:', err);
        process.exit(1);
    });
