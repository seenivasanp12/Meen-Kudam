'use strict';
const { Router } = require('express');
const { body }   = require('express-validator');
const { login, getOrders, getStats, toggleOpen } = require('../controllers/restaurant.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { authLimiter, apiLimiter }   = require('../middleware/rateLimiter');

const router       = Router();
const isRestaurant = requireRole('restaurant', 'admin');

// Public: restaurant staff login (no JWT required)
router.post(
  '/login',
  authLimiter,
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
  login
);

// All routes below require auth + restaurant/admin role
router.use(authenticate, isRestaurant, apiLimiter);

router.get('/orders', getOrders);
router.get('/stats',  getStats);
router.patch(
  '/toggle-open',
  body('isOpen').isBoolean().withMessage('isOpen must be boolean'),
  toggleOpen
);

module.exports = router;
