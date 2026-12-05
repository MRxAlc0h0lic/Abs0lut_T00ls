const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { maybeUpload } = require('../middleware/upload');

router.get('/', categoryController.getCategories);
router.post('/', authenticate, isAdmin, maybeUpload, categoryController.createCategory);
router.delete('/:id', authenticate, isAdmin, categoryController.deleteCategory);

module.exports = router;
