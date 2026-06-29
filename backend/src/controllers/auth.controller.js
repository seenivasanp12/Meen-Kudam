'use strict';
const bcrypt       = require('bcryptjs');
const { validationResult } = require('express-validator');
const OTP          = require('../models/OTP');
const User         = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const { sendOTPSms }    = require('../utils/sendSMS');
const logger       = require('../utils/logger');
const { OTP_TTL_SECONDS, OTP_LENGTH, OTP_MAX_ATTEMPTS } = require('../config/constants');

// Dev/test bypass: always accept this phone+OTP pair outside production
const DEV_PHONE = '+919999999999';
const DEV_OTP   = '123456';

function generateOTP() {
  return String(Math.floor(Math.random() * 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
}

async function sendOTP(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { phone } = req.body;

    // Invalidate any existing OTPs for this phone
    await OTP.deleteMany({ phone });

    const otp       = generateOTP();
    const otpHash   = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

    await OTP.create({ phone, otpHash, expiresAt });

    await sendOTPSms(phone, otp);

    logger.info(`OTP sent to ${phone}`);
    return res.json({ success: true, message: 'OTP sent successfully', expiresIn: OTP_TTL_SECONDS });
  } catch (err) {
    next(err);
  }
}

async function verifyOTP(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { phone, otp } = req.body;

    const isDevBypass =
      process.env.NODE_ENV !== 'production' &&
      phone === DEV_PHONE &&
      otp   === DEV_OTP;

    if (!isDevBypass) {
      const otpDoc = await OTP.findOne({ phone, isUsed: false, expiresAt: { $gt: new Date() } })
        .sort({ createdAt: -1 });

      if (!otpDoc) {
        return res.status(400).json({ success: false, message: 'OTP expired or not found. Please request a new one.' });
      }

      if (otpDoc.attempts >= OTP_MAX_ATTEMPTS) {
        await OTP.deleteOne({ _id: otpDoc._id });
        return res.status(400).json({ success: false, message: 'Too many wrong attempts. Please request a new OTP.' });
      }

      const isMatch = await bcrypt.compare(otp, otpDoc.otpHash);
      if (!isMatch) {
        await OTP.updateOne({ _id: otpDoc._id }, { $inc: { attempts: 1 } });
        const remaining = OTP_MAX_ATTEMPTS - (otpDoc.attempts + 1);
        return res.status(400).json({ success: false, message: `Invalid OTP. ${remaining} attempt(s) remaining.` });
      }

      // Mark OTP used
      await OTP.updateOne({ _id: otpDoc._id }, { isUsed: true });
    } else {
      logger.info(`[DEV] Bypass OTP accepted for ${phone}`);
    }

    // Upsert user
    const user = await User.findOneAndUpdate(
      { phone },
      { $set: { isVerified: true, lastLoginAt: new Date() }, $setOnInsert: { phone } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const token = generateToken(user._id, user.role);

    logger.info(`User ${user._id} authenticated via OTP`);
    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id:         user._id,
        phone:      user.phone,
        name:       user.name,
        email:      user.email,
        role:       user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  return res.json({ success: true, user: req.user });
}

module.exports = { sendOTP, verifyOTP, getMe };
