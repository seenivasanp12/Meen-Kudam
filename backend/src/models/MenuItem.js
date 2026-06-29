'use strict';
const { Schema, model } = require('mongoose');
const { MEAL_PERIODS, DISH_CATEGORIES } = require('../config/constants');

const addonSchema = new Schema({
  name:  { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
}, { _id: false });

const menuItemSchema = new Schema({
  // itemCode mirrors the frontend `id` field (e.g. 'bk-001', 'dn-009')
  itemCode: {
    type:     String,
    required: true,
    unique:   true,
    trim:     true,
    index:    true,
  },
  name: {
    type:     String,
    required: true,
    trim:     true,
    maxlength:200,
  },
  nameInTamil: {
    type:  String,
    trim:  true,
  },
  description: {
    type:     String,
    required: true,
    trim:     true,
    maxlength:1000,
  },
  price: {
    type:     Number,
    required: true,
    min:      0,
  },
  originalPrice: {
    type: Number,
    min:  0,
  },
  category: {
    type:     String,
    required: true,
    enum:     DISH_CATEGORIES,
    index:    true,
  },
  mealPeriod: {
    type:     String,
    required: true,
    enum:     MEAL_PERIODS,
    index:    true,
  },
  isVeg: {
    type:    Boolean,
    required:true,
    index:   true,
  },
  isSpicy: {
    type:    Boolean,
    default: false,
  },
  isBestseller: {
    type:    Boolean,
    default: false,
    index:   true,
  },
  isChefSpecial: {
    type:    Boolean,
    default: false,
  },
  rating: {
    type: Number,
    min:  1,
    max:  5,
  },
  reviewCount: {
    type: Number,
    min:  0,
    default: 0,
  },
  prepTime: {
    type: Number,  // minutes
    min:  0,
  },
  calories: {
    type: Number,
    min:  0,
  },
  image: {
    type: String,
    trim: true,
  },
  tags: {
    type:    [String],
    default: [],
  },
  addons: {
    type:    [addonSchema],
    default: [],
  },
  // Operations fields (not in frontend interface)
  isAvailable: {
    type:    Boolean,
    default: true,
    index:   true,
  },
  sortOrder: {
    type:    Number,
    default: 0,
  },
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

// Compound indexes for common query patterns
menuItemSchema.index({ mealPeriod: 1, isAvailable: 1 });
menuItemSchema.index({ mealPeriod: 1, isVeg: 1, isAvailable: 1 });
menuItemSchema.index({ category: 1, isAvailable: 1 });
menuItemSchema.index({ isBestseller: 1, rating: -1 });
menuItemSchema.index({ name: 'text', description: 'text', nameInTamil: 'text', tags: 'text' });

module.exports = model('MenuItem', menuItemSchema);
