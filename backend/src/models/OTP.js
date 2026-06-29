'use strict';
const { Schema, model } = require('mongoose');

const otpSchema = new Schema({
  phone: {
    type:     String,
    required: true,
    index:    true,
  },
  otpHash: {
    type:     String,
    required: true,
  },
  expiresAt: {
    type:     Date,
    required: true,
    // MongoDB TTL index — document is auto-deleted after this timestamp
    index:    { expireAfterSeconds: 0 },
  },
  attempts:  { type: Number, default: 0 },
  isUsed:    { type: Boolean, default: false },
}, { timestamps: true });

// Compound index: one active OTP per phone
otpSchema.index({ phone: 1, isUsed: 1, expiresAt: 1 });

module.exports = model('OTP', otpSchema);
