const express = require('express');
const { uploadReport, analyzeReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/upload', protect, uploadReport);
router.get('/analyze/:id', protect, analyzeReport);

module.exports = router;
