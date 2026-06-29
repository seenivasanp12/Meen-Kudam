'use strict';
const { Schema, model } = require('mongoose');
const { ORDER_STATUS } = require('../config/constants');

const statusValues = Object.values(ORDER_STATUS);

const orderItemSchema = new Schema({
  menuItemId:  { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  itemCode:    { type: String },          // snapshot for reference
  name:        { type: String, required: true },
  nameInTamil: { type: String },
  price:       { type: Number, required: true, min: 0 },
  quantity:    { type: Number, required: true, min: 1 },
  addons:      [{ name: String, price: Number }],
}, { _id: false });

const deliveryAddressSchema = new Schema({
  street:   { type: String, required: true },
  city:     { type: String, required: true, default: 'Nagercoil' },
  pincode:  { type: String, required: true },
  landmark: { type: String },
  lat:      { type: Number },
  lng:      { type: Number },
}, { _id: false });

const statusHistorySchema = new Schema({
  status:    { type: String, enum: statusValues, required: true },
  timestamp: { type: Date, default: Date.now },
  note:      { type: String },
}, { _id: false });

const orderSchema = new Schema({
  orderNumber: {
    type:   String,
    unique: true,
    index:  true,
  },

  // Relations
  userId:       { type: Schema.Types.ObjectId, ref: 'User',       required: true, index: true },
  restaurantId: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },

  // Items snapshot (prices captured at order time — never recalculate from live menu)
  items: {
    type:     [orderItemSchema],
    required: true,
    validate: { validator: v => v.length > 0, message: 'Order must have at least one item' },
  },

  // Status
  status: {
    type:    String,
    enum:    statusValues,
    default: ORDER_STATUS.PENDING,
    index:   true,
  },
  statusHistory: { type: [statusHistorySchema], default: [] },

  // Delivery
  deliveryAddress: { type: deliveryAddressSchema, required: true },
  estimatedDeliveryTime: { type: Date },

  // Payment
  paymentMethod: {
    type:    String,
    enum:    ['razorpay', 'cod'],
    required:true,
  },
  paymentStatus: {
    type:    String,
    enum:    ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
    index:   true,
  },
  razorpayOrderId:   { type: String },
  razorpayPaymentId: { type: String },

  // Financials (all in INR, stored in full rupees)
  subtotal:      { type: Number, required: true, min: 0 },
  deliveryCharge:{ type: Number, required: true, min: 0, default: 0 },
  gst:           { type: Number, required: true, min: 0, default: 0 },
  discount:      { type: Number, min: 0, default: 0 },
  couponCode:    { type: String, trim: true },
  codFee:        { type: Number, min: 0, default: 0 },
  totalAmount:   { type: Number, required: true, min: 0 },

  // Misc
  specialInstructions: { type: String, trim: true, maxlength: 500 },
}, {
  timestamps: true,
  toJSON: {
    virtuals:  true,
    transform: (_doc, ret) => { delete ret.__v; return ret; },
  },
});

// Auto-generate a human-readable order number before save
orderSchema.pre('save', async function (next) {
  if (!this.isNew) return next();

  const now     = new Date();
  const yyyymmdd= now.toISOString().slice(0, 10).replace(/-/g, '');
  const count   = await model('Order').countDocuments() + 1;
  this.orderNumber = `MK-${yyyymmdd}-${String(count).padStart(4, '0')}`;

  // Push initial status into history
  this.statusHistory.push({ status: this.status, note: 'Order placed' });

  next();
});

// Push to statusHistory whenever status changes
orderSchema.pre('save', function (next) {
  if (this.isModified('status') && !this.isNew) {
    this.statusHistory.push({ status: this.status });
  }
  next();
});

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

module.exports = model('Order', orderSchema);
