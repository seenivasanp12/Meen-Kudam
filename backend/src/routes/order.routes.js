'use strict';
const { Router } = require('express');
const { body }   = require('express-validator');
const { create, verifyPayment, getMyOrders, getById, updateStatus } = require('../controllers/order.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { apiLimiter }   = require('../middleware/rateLimiter');

const router = Router();

router.use(authenticate, apiLimiter);

// Create order (Razorpay or COD)
router.post(
  '/',
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.itemCode').notEmpty().withMessage('Each item must have an itemCode'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('deliveryAddress.street').notEmpty().withMessage('Street is required'),
  body('deliveryAddress.pincode').notEmpty().withMessage('Pincode is required'),
  body('paymentMethod').isIn(['razorpay', 'cod']).withMessage('paymentMethod must be razorpay or cod'),
  body('couponCode').optional().isString(),
  create
);

// Verify Razorpay payment signature — must be before /:id to avoid conflict
router.post(
  '/:id/verify-payment',
  body('razorpayPaymentId').notEmpty().withMessage('razorpayPaymentId is required'),
  body('razorpaySignature').notEmpty().withMessage('razorpaySignature is required'),
  verifyPayment
);

// Status update — restaurant/admin only; before /:id to avoid param conflict
router.patch(
  '/:id/status',
  requireRole('restaurant', 'admin'),
  body('status').notEmpty().withMessage('status is required'),
  updateStatus
);

router.get('/my', getMyOrders);
router.get('/:id', getById);

module.exports = router;
