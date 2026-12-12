const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { getStats } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/stats', authenticate, getStats);

module.exports = router;
