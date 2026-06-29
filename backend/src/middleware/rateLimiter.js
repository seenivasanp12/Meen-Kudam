'use strict';
const rateLimit = require('express-rate-limit');
const {
  AUTH_WINDOW_MS, AUTH_MAX_REQUESTS,
  OTP_WINDOW_MS,  OTP_MAX_SENDS,
  API_WINDOW_MS,  API_MAX_REQUESTS,
} = require('../config/constants');

const makeJson = (message) => (_req, res) =>
  res.status(429).json({ success: false, message });

const authLimiter = rateLimit({
  windowMs:         AUTH_WINDOW_MS,
  max:              AUTH_MAX_REQUESTS,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler:          makeJson('Too many auth attempts. Please try again in 15 minutes.'),
});

const otpLimiter = rateLimit({
  windowMs:         OTP_WINDOW_MS,
  max:              OTP_MAX_SENDS,
  keyGenerator:     (req) => req.body?.phone || req.ip,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler:          makeJson('Too many OTP requests. Please wait before requesting another.'),
});

const apiLimiter = rateLimit({
  windowMs:         API_WINDOW_MS,
  max:              API_MAX_REQUESTS,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler:          makeJson('Rate limit exceeded. Please slow down.'),
});

module.exports = { authLimiter, otpLimiter, apiLimiter };
