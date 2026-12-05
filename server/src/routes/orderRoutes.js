const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, isAdmin, optionalAuthenticate } = require('../middleware/auth');

router.post('/', optionalAuthenticate, orderController.createOrder);
router.get('/', authenticate, isAdmin, orderController.getOrders); // Admin get all
router.patch('/:id/status', authenticate, isAdmin, orderController.updateOrderStatus);
router.delete('/:id', authenticate, isAdmin, orderController.deleteOrder);
router.get('/my', authenticate, orderController.getMyOrders);

module.exports = router;
