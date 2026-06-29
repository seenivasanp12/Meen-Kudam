'use strict';
const { Router } = require('express');
const { body }   = require('express-validator');
const { getProfile, updateProfile, addAddress, removeAddress } = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { apiLimiter }   = require('../middleware/rateLimiter');

const router = Router();

router.use(authenticate, apiLimiter);

router.get('/profile', getProfile);

router.put(
  '/profile',
  body('name').optional().trim().isLength({ max: 100 }),
  body('email').optional().isEmail().normalizeEmail(),
  updateProfile
);

router.post(
  '/addresses',
  body('street').notEmpty().withMessage('Street is required'),
  body('pincode').notEmpty().withMessage('Pincode is required'),
  body('city').optional().trim(),
  body('label').optional().trim(),
  body('isDefault').optional().isBoolean(),
  addAddress
);

router.delete('/addresses/:addressId', removeAddress);

module.exports = router;
