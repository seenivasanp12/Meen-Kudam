'use strict';
const { Schema, model } = require('mongoose');
const { ROLES } = require('../config/constants');

const addressSchema = new Schema({
  label:    { type: String, trim: true, default: 'Home' },  // 'Home', 'Work', etc.
  street:   { type: String, required: true, trim: true },
  city:     { type: String, required: true, trim: true, default: 'Nagercoil' },
  pincode:  { type: String, required: true, trim: true },
  landmark: { type: String, trim: true },
  lat:      { type: Number },
  lng:      { type: Number },
  isDefault:{ type: Boolean, default: false },
}, { _id: true });

const userSchema = new Schema({
  name: {
    type: String,
    trim: true,
    maxlength: 100,
  },
  phone: {
    type:     String,
    required: true,
    unique:   true,
    trim:     true,
    match:    [/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format'],
  },
  email: {
    type:      String,
    lowercase: true,
    trim:      true,
    sparse:    true,
    match:     [/^\S+@\S+\.\S+$/, 'Invalid email format'],
  },
  role: {
    type:    String,
    enum:    Object.values(ROLES),
    default: ROLES.CUSTOMER,
    index:   true,
  },
  addresses:  { type: [addressSchema], default: [] },
  fcmToken:   { type: String },          // Firebase push notification token
  isVerified: { type: Boolean, default: false },
  isActive:     { type: Boolean, default: true },
  lastLoginAt:  { type: Date },
  passwordHash: { type: String, select: false },   // restaurant/admin staff only
}, {
  timestamps: true,
  toJSON: {
    virtuals:  true,
    transform: (_doc, ret) => {
      delete ret.__v;
      return ret;
    },
  },
});

userSchema.index({ phone: 1 });
userSchema.index({ email: 1 }, { sparse: true });

// Ensure at most one default address per user
userSchema.pre('save', function (next) {
  if (this.isModified('addresses')) {
    const defaults = this.addresses.filter(a => a.isDefault);
    if (defaults.length > 1) {
      // Keep only the last one as default
      this.addresses.forEach((a, i) => {
        a.isDefault = i === this.addresses.length - 1 && defaults.includes(a);
      });
    }
  }
  next();
});

module.exports = model('User', userSchema);
