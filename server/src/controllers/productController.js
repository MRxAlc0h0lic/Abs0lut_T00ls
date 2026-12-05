const Product = require('../models/productModel');
const Category = require('../models/categoryModel');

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
        if (!productData.name || !productData.category || !Number.isFinite(price)) {
            return res.status(400).json({ error: 'Name, category, and valid price are required' });
        }
        productData.price = price;
        productData.category = String(productData.category).trim().toLowerCase();
        const existingCategory = await Category.findByName(productData.category);
        if (!existingCategory) {
            return res.status(400).json({ error: 'Category does not exist. Please add it in Admin first.' });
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
    try {
        const productData = { ...req.body };
        if (productData.price !== undefined) {
            const price = Number(productData.price);
            if (!Number.isFinite(price)) {
                return res.status(400).json({ error: 'Valid price is required' });
            }
            productData.price = price;
        }
        if (productData.category !== undefined) {
            productData.category = String(productData.category).trim().toLowerCase();
            const existingCategory = await Category.findByName(productData.category);
            if (!existingCategory) {
                return res.status(400).json({ error: 'Category does not exist. Please add it in Admin first.' });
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
                return res.status(400).json({ error: 'Stock must be a non-negative number' });
            }
            productData.stock = stock;
        }
        if (req.file) {
            productData.image = `/uploads/${req.file.filename}`;
        }

        const updated = await Product.update(req.params.id, productData);
        if (!updated) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({ success: true });
    } catch (err) {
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
