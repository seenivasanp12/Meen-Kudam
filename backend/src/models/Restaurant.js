'use strict';
const { Schema, model } = require('mongoose');

const restaurantSchema = new Schema({
  name:          { type: String, required: true, trim: true },
  tagline:       { type: String, trim: true },
  address:       { type: String, trim: true },
  phone:         { type: String, trim: true },
  email:         { type: String, lowercase: true, trim: true },
  rating:        { type: Number, default: 0 },
  reviewCount:   { type: Number, default: 0 },
  deliveryTime:  { type: String },                   // e.g. "35–50 min"
  minOrder:      { type: Number, default: 0 },
  deliveryRadius:{ type: String },
  deliveryFee:   { type: Number, default: 40 },
  freeDeliveryThreshold: { type: Number, default: 399 },
  established:   { type: Number },
  openingHours:  { type: Schema.Types.Mixed, default: {} },
  socialLinks:   { type: Schema.Types.Mixed, default: {} },
  awards:        { type: [String], default: [] },
  specialties:   { type: [String], default: [] },
  fssaiLicense:  { type: String, default: '12423001000123' },
  gstNumber:     { type: String, default: '33AADCM1234Q1Z5' },
  isActive:      { type: Boolean, default: true },
  isOpen:        { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => { delete ret.__v; return ret; },
  },
});

module.exports = model('Restaurant', restaurantSchema);
