const Category = require('../models/categoryModel');

const normalizeName = (name) => String(name || '').trim().toLowerCase();

exports.getCategories = async (req, res) => {
    try {
        const categories = await Category.getAll();
        res.json(categories);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.createCategory = async (req, res) => {
    try {
        const name = normalizeName(req.body.name);
        const image = req.file
            ? `/uploads/${req.file.filename}`
            : (req.body.image ? String(req.body.image).trim() : '');

        if (!name) {
            return res.status(400).json({ error: 'Category name is required' });
        }

        const existing = await Category.findByName(name);
        if (existing) {
            return res.status(409).json({ error: 'Category already exists' });
        }

        const id = await Category.create({ name, image });
        res.status(201).json({ success: true, id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteCategory = async (req, res) => {
    try {
        await Category.delete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
