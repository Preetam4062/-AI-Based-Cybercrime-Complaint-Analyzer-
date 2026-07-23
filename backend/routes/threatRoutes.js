const express = require('express');
const { lookupThreat } = require('../controllers/threatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/lookup', protect, lookupThreat);

module.exports = router;
