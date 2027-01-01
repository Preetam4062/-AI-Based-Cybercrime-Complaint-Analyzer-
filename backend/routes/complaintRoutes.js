const express = require('express');

const {
  getComplaints,
  trackComplaint,
  downloadEvidence,
  previewEvidence,
  createComplaint,
  getStats,
  analyzeComplaint
} = require('../controllers/complaintController');

const { protect } = require('../middleware/auth');

const { upload, examine } = require('../utils/evidence');
const router = express.Router();

router.use(protect);
router.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

// Get complaints / create complaint
router.route('/')
  .get(getComplaints)
  .post(upload, createComplaint);

router.get('/:id/evidence/:fileId', downloadEvidence);
router.post('/evidence/check', upload, previewEvidence);

// Temporary single-input analysis. There is no case write or evidence storage here.
router.post('/quick-check', (req, res, next) => {
  if (req.is('multipart/form-data')) return upload(req, res, next);
  next();
}, async (req, res) => {
  const files = req.files || [];
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (files.length > 1 || (files.length && text) || (!files.length && (text.length < 12 || text.length > 5000))) {
    return res.status(400).json({ success: false, error: 'Provide one file or 12 to 5,000 characters of text.' });
  }
  const result = await examine(text, 0, files, true);
  if (result.invalid || result.busy) return res.status(result.busy ? 503 : 400).json({
    success: false, error: result.busy ? 'Analysis is busy. Try again shortly.' : 'Use a valid image, text file or unlocked PDF of up to five pages.'
  });
  res.json({ success: true, data: result });
});

// Track one case or read account statistics
router.get('/track/:reference', trackComplaint);
router.get('/stats', getStats);

// Analyze complaint
router.post('/analyze', analyzeComplaint);

module.exports = router;