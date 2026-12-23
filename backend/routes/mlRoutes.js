const express = require('express');

const {
  predictAttack,
  mlHealth
} = require('../controllers/mlController');

const router = express.Router();

router.get('/health', mlHealth);
router.post('/predict', predictAttack);

module.exports = router;