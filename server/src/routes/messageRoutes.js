const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { maybeUpload } = require('../middleware/upload');

router.get('/with-admin', authenticate, messageController.getWithAdmin);
router.post('/to-admin', authenticate, maybeUpload, messageController.sendToAdmin);

router.get('/with-user/:id', authenticate, isAdmin, messageController.getWithUser);
router.post('/to-user/:id', authenticate, isAdmin, maybeUpload, messageController.sendToUser);

module.exports = router;
