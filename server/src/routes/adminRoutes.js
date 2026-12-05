const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const settingController = require('../controllers/settingController');
const { authenticate, isAdmin } = require('../middleware/auth');

router.post('/login', authController.login); // Uses DB auth now
router.get('/stats', authenticate, isAdmin, adminController.getStats);
router.get('/users', authenticate, isAdmin, adminController.getUsers);
router.delete('/users/:id', authenticate, isAdmin, adminController.deleteUser);
router.patch('/users/:id/role', authenticate, isAdmin, adminController.updateUserRole);
router.get('/social-links', authenticate, isAdmin, settingController.getSocialLinks);
router.put('/social-links', authenticate, isAdmin, settingController.updateSocialLinks);

module.exports = router;
