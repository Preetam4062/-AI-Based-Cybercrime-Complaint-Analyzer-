const express = require('express');
const { sendMessage } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/message', protect, sendMessage);

module.exports = router;
