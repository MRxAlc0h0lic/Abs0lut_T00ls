const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { maybeUpload } = require('../middleware/upload');

router.get('/', productController.getProducts);
router.get('/categories', productController.getCategories);
router.get('/:id', productController.getProductById);
router.post('/:id/rating', authenticate, productController.rateProduct);
router.delete('/', authenticate, isAdmin, productController.deleteAllProducts);
router.post('/', authenticate, isAdmin, maybeUpload, productController.createProduct);
router.patch('/:id', authenticate, isAdmin, maybeUpload, productController.updateProduct);
router.delete('/:id', authenticate, isAdmin, productController.deleteProduct);

module.exports = router;
