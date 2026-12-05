const express = require('express');
const router = express.Router();
const settingController = require('../controllers/settingController');

router.get('/social-links', settingController.getSocialLinks);

module.exports = router;
