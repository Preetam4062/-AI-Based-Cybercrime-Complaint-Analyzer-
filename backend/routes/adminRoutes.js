const express = require('express');

const {
  getDashboardStats,
  getCases,
  getCaseById,
  updateCaseStatus,
  getUsers
} = require('../controllers/adminController');

const {
  protect,
  authorize
} = require('../middleware/auth');

const router = express.Router();

// Every admin route requires:
// 1. Valid JWT
// 2. role === "admin"
router.use(protect, authorize('admin'));
router.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

router.get('/stats', getDashboardStats);

router.get('/cases', getCases);

router.get('/cases/:id', getCaseById);

router.patch('/cases/:id/status', updateCaseStatus);

router.get('/users', getUsers);

module.exports = router;