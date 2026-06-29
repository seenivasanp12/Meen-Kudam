'use strict';
const { Router }   = require('express');
const { body }     = require('express-validator');
const { sendOTP, verifyOTP, getMe } = require('../controllers/auth.controller');
const { authenticate }  = require('../middleware/auth.middleware');
const { authLimiter, otpLimiter } = require('../middleware/rateLimiter');

const router = Router();

router.post(
  '/send-otp',
  authLimiter,
  otpLimiter,
  body('phone')
    .trim()
    .matches(/^\+?[1-9]\d{9,14}$/)
    .withMessage('Invalid phone number'),
  sendOTP
);

router.post(
  '/verify-otp',
  authLimiter,
  body('phone')
    .trim()
    .matches(/^\+?[1-9]\d{9,14}$/)
    .withMessage('Invalid phone number'),
  body('otp')
    .trim()
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be 6 digits'),
  verifyOTP
);

router.get('/me', authenticate, getMe);

module.exports = router;
