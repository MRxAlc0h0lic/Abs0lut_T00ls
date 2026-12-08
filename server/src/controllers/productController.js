const fs = require('fs');
const path = require('path');
const Product = require('../models/productModel');
const Category = require('../models/categoryModel');

const UPLOAD_DIR = path.join(__dirname, '../../public/uploads');

// Remove a file multer already wrote when the request is rejected afterwards.
const discardUpload = (file) => {
    if (file && file.path) fs.promises.unlink(file.path).catch(() => {});
};

// Delete an uploaded image that no product references any more.
// Only files inside public/uploads are ever touched (never the /catalog art).
const removeOrphanUpload = async (imagePath) => {
    if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;
    const name = path.basename(imagePath);
    if (!name || name === '.gitkeep') return;
    if (await Product.countByImage(imagePath)) return;
    fs.promises.unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
};

// Image references must be a site path (/catalog/..., /uploads/...) or an http(s) URL.
const isSafeImageRef = (value) =>
    typeof value === 'string' && (/^\/(?!\/)/.test(value) || /^https?:\/\//i.test(value));

const parseTags = (tags) => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    if (typeof tags === 'string') {
        try {
            const parsed = JSON.parse(tags);
            if (Array.isArray(parsed)) return parsed;
        } catch (err) {
            // ignore JSON parse errors and fall back to CSV parsing
        }
        return tags
            .split(',')
            .map(t => t.trim())
            .filter(Boolean);
    }
    return [];
};

const parseSpecs = (specs) => {
    if (!specs) return {};
    if (typeof specs === 'object' && !Array.isArray(specs)) return specs;
    if (typeof specs === 'string') {
        try {
            const parsed = JSON.parse(specs);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
        } catch (err) {
            // fall through to "Key: value" per-line parsing
        }
        const out = {};
        specs.split('\n').forEach((line) => {
            const idx = line.indexOf(':');
            if (idx > 0) out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        });
        return out;
    }
    return {};
};

const parseStock = (value) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};

exports.getProducts = async (req, res) => {
    try {
        const products = await Product.getAll(req.query);
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getCategories = async (req, res) => {
    try {
        const categories = await Product.getCategories();
        res.json(categories);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const product = await Product.getById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.createProduct = async (req, res) => {
    try {
        const productData = { ...req.body };
        const price = Number(productData.price);
        if (!productData.name || !productData.category || !Number.isFinite(price) || price < 0) {
            discardUpload(req.file);
            return res.status(400).json({ error: 'Name, category, and valid price are required' });
        }
        productData.price = price;
        productData.category = String(productData.category).trim().toLowerCase();
        const existingCategory = await Category.findByName(productData.category);
        if (!existingCategory) {
            discardUpload(req.file);
            return res.status(400).json({ error: 'Category does not exist. Please add it in Admin first.' });
        }
        if (!req.file && productData.image && !isSafeImageRef(String(productData.image).trim())) {
            return res.status(400).json({ error: 'Image must be a /path on this site or an http(s) URL' });
        }
        productData.tags = parseTags(productData.tags);
        productData.specs = parseSpecs(productData.specs);
        const stock = parseStock(productData.stock);
        productData.stock = stock === null ? 0 : stock;
        if (req.file) {
            productData.image = `/uploads/${req.file.filename}`;
        }
        const id = await Product.create(productData);
        res.json({ success: true, id, image: productData.image });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updateProduct = async (req, res) => {
    const reject = (status, error) => {
        discardUpload(req.file);
        return res.status(status).json({ error });
    };
    try {
        const existing = await Product.getById(req.params.id);
        if (!existing) return reject(404, 'Product not found');

        const productData = { ...req.body };
        if (productData.name !== undefined) {
            productData.name = String(productData.name).trim();
            if (!productData.name) return reject(400, 'Name cannot be empty');
        }
        if (productData.description !== undefined) {
            productData.description = String(productData.description).trim();
        }
        if (productData.price !== undefined) {
            const price = Number(productData.price);
            if (!Number.isFinite(price) || price < 0) {
                return reject(400, 'Price must be a non-negative number');
            }
            productData.price = Math.round(price * 100) / 100;
        }
        if (productData.category !== undefined) {
            productData.category = String(productData.category).trim().toLowerCase();
            const existingCategory = await Category.findByName(productData.category);
            if (!existingCategory) {
                return reject(400, 'Category does not exist. Please add it in Admin first.');
            }
        }
        if (productData.tags !== undefined) {
            productData.tags = parseTags(productData.tags);
        }
        if (productData.specs !== undefined) {
            productData.specs = parseSpecs(productData.specs);
        }
        if (productData.stock !== undefined) {
            const stock = parseStock(productData.stock);
            if (stock === null) {
                return reject(400, 'Stock must be a non-negative number');
            }
            productData.stock = stock;
        }
        if (req.file) {
            productData.image = `/uploads/${req.file.filename}`;
        } else if (productData.image !== undefined) {
            productData.image = String(productData.image).trim();
            if (productData.image && !isSafeImageRef(productData.image)) {
                return reject(400, 'Image must be a /path on this site or an http(s) URL');
            }
            if (!productData.image) productData.image = null;
        }

        await Product.update(req.params.id, productData);
        const updated = await Product.getById(req.params.id);

        if (updated.image !== existing.image) await removeOrphanUpload(existing.image);

        res.json({ success: true, product: updated });
    } catch (err) {
        discardUpload(req.file);
        res.status(500).json({ error: err.message });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        await Product.delete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteAllProducts = async (req, res) => {
    try {
        await Product.deleteAll();
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.rateProduct = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ error: 'Login required to rate products' });
        }

        const rating = Number(req.body.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be an integer between 1 and 5' });
        }

        const product = await Product.getById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const stats = await Product.rate(req.params.id, req.user.id, rating);
        res.json(stats);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
