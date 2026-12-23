const express = require('express');

const {
  getComplaints,
  createComplaint,
  getStats,
  analyzeComplaint
} = require('../controllers/complaintController');

const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Get complaints / create complaint
router.route('/')
  .get(getComplaints)
  .post(createComplaint);

// Complaint statistics
router.get('/stats', getStats);

// Analyze complaint
router.post('/analyze', analyzeComplaint);

module.exports = router;