
const express = require('express');
const { listEngineers } = require('../controllers/userController');
const {
  authenticate,
  authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.get('/engineers', authorize('ADMIN'), listEngineers);

module.exports = router;
