'use strict';
const crypto     = require('crypto');
const { validationResult } = require('express-validator');
const MenuItem   = require('../models/MenuItem');
const Order      = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const logger     = require('../utils/logger');
const {
  DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, GST_RATE, DEFAULT_PAGE_SIZE,
  COD_FEE, COUPONS, ORDER_STATUS,
} = require('../config/constants');

// ── Lazy-init Razorpay (only requires the package if credentials are configured) ──
let _razorpay = null;
function getRazorpay() {
  if (_razorpay) return _razorpay;
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_SECRET) {
    throw Object.assign(new Error('Razorpay credentials not configured'), { statusCode: 503 });
  }
  // Dynamic require so startup doesn't crash when razorpay package is not installed
  let Razorpay;
  try { Razorpay = require('razorpay'); } catch {
    throw Object.assign(
      new Error('razorpay package not installed — run: npm install razorpay'),
      { statusCode: 503 }
    );
  }
  _razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_SECRET });
  return _razorpay;
}

// ── Coupon validation ─────────────────────────────────────────────────────────
async function validateCoupon(code, subtotal, userId) {
  const coupon = COUPONS[code.toUpperCase()];
  if (!coupon) return { error: 'Invalid coupon code' };

  if (coupon.firstOrderOnly) {
    const count = await Order.countDocuments({ userId, paymentStatus: { $ne: 'failed' } });
    if (count > 0) return { error: 'FIRST50 is only valid on your first order' };
  }

  const discount = coupon.type === 'percent'
    ? Math.round(subtotal * coupon.value / 100)
    : Math.min(coupon.value, subtotal);

  return { discount, description: coupon.description };
}

// ── POST /api/orders ──────────────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const {
      items: cartItems,
      deliveryAddress,
      paymentMethod,
      couponCode,
      specialInstructions,
    } = req.body;

    // ── Validate + price-lock items from DB ──────────────────────────────────
    const itemCodes = cartItems.map(ci => ci.itemCode);
    const dbItems   = await MenuItem.find({ itemCode: { $in: itemCodes }, isAvailable: true }).lean();

    if (dbItems.length !== cartItems.length) {
      return res.status(422).json({ success: false, message: 'One or more items are unavailable or not found' });
    }

    const dbMap = {};
    dbItems.forEach(i => { dbMap[i.itemCode] = i; });

    const orderItems = cartItems.map(ci => ({
      menuItemId:  dbMap[ci.itemCode]._id,
      itemCode:    ci.itemCode,
      name:        dbMap[ci.itemCode].name,
      nameInTamil: dbMap[ci.itemCode].nameInTamil,
      price:       dbMap[ci.itemCode].price,          // server-side price, never trust client
      quantity:    Math.max(1, parseInt(ci.quantity, 10)),
      addons:      [],
    }));

    // ── Pricing ──────────────────────────────────────────────────────────────
    const subtotal       = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryCharge = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const codFee         = paymentMethod === 'cod' ? COD_FEE : 0;
    const gst            = Math.round(subtotal * GST_RATE);

    // ── Coupon ───────────────────────────────────────────────────────────────
    let discount   = 0;
    let appliedCode = undefined;
    if (couponCode) {
      const result = await validateCoupon(couponCode, subtotal, req.user._id);
      if (result.error) {
        return res.status(400).json({ success: false, message: result.error });
      }
      discount    = result.discount;
      appliedCode = couponCode.toUpperCase();
    }

    const totalAmount = subtotal + deliveryCharge + gst + codFee - discount;

    // ── Restaurant ───────────────────────────────────────────────────────────
    const restaurant = await Restaurant.findOne().lean();
    if (!restaurant) {
      return res.status(500).json({ success: false, message: 'Restaurant configuration missing' });
    }

    const estimatedDeliveryTime = new Date(Date.now() + 45 * 60 * 1000);

    // ── Create DB order ──────────────────────────────────────────────────────
    const order = await Order.create({
      userId:         req.user._id,
      restaurantId:   restaurant._id,
      items:          orderItems,
      deliveryAddress,
      paymentMethod,
      subtotal,
      deliveryCharge,
      gst,
      discount,
      couponCode:     appliedCode,
      codFee,
      totalAmount,
      estimatedDeliveryTime,
      specialInstructions,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
      status:        paymentMethod === 'cod' ? ORDER_STATUS.CONFIRMED : ORDER_STATUS.PENDING,
    });

    // ── Razorpay order (online payment) ──────────────────────────────────────
    if (paymentMethod === 'razorpay') {
      try {
        const rzp = getRazorpay();
        const rzpOrder = await rzp.orders.create({
          amount:   Math.round(totalAmount * 100),  // paise
          currency: 'INR',
          receipt:  order.orderNumber,
        });
        order.razorpayOrderId = rzpOrder.id;
        await order.save();

        logger.info(`Razorpay order ${rzpOrder.id} created for DB order ${order._id}`);
        return res.status(201).json({
          success: true,
          data: {
            _id:             order._id,
            orderNumber:     order.orderNumber,
            razorpayOrderId: rzpOrder.id,
            totalAmount:     order.totalAmount,
            estimatedDeliveryTime: order.estimatedDeliveryTime,
          },
        });
      } catch (err) {
        // Razorpay order creation failed — cancel the DB order
        await Order.deleteOne({ _id: order._id });
        logger.error(`Razorpay order creation failed: ${err.message}`);
        return res.status(502).json({ success: false, message: 'Payment gateway error. Please try again.' });
      }
    }

    // COD — emit new_order to restaurant room then return
    const ioCOD = req.app.get('io');
    if (ioCOD) {
      ioCOD.to(`restaurant_${restaurant._id}`).emit('new_order', buildOrderPayload(order));
    }
    logger.info(`COD order ${order.orderNumber} placed by user ${req.user._id}`);
    return res.status(201).json({
      success: true,
      data: {
        _id:             order._id,
        orderNumber:     order.orderNumber,
        totalAmount:     order.totalAmount,
        estimatedDeliveryTime: order.estimatedDeliveryTime,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ── POST /api/orders/:id/verify-payment ──────────────────────────────────────
async function verifyPayment(req, res, next) {
  try {
    const { razorpayPaymentId, razorpaySignature } = req.body;

    if (!razorpayPaymentId || !razorpaySignature) {
      return res.status(422).json({ success: false, message: 'razorpayPaymentId and razorpaySignature are required' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (String(order.userId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (order.paymentStatus === 'paid') {
      return res.json({ success: true, data: order, message: 'Already verified' });
    }
    if (!order.razorpayOrderId) {
      return res.status(400).json({ success: false, message: 'This order is not a Razorpay order' });
    }

    // ── HMAC-SHA256 signature verification ───────────────────────────────────
    const body             = `${order.razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSig      = crypto
      .createHmac('sha256', process.env.RAZORPAY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSig !== razorpaySignature) {
      logger.warn(`Invalid Razorpay signature for order ${order._id}`);
      return res.status(400).json({ success: false, message: 'Payment verification failed — invalid signature' });
    }

    // ── Mark paid + confirmed ─────────────────────────────────────────────────
    order.paymentStatus      = 'paid';
    order.status             = ORDER_STATUS.CONFIRMED;
    order.razorpayPaymentId  = razorpayPaymentId;
    await order.save();

    // Notify restaurant — Razorpay order is now confirmed
    const ioRzp = req.app.get('io');
    if (ioRzp && order.restaurantId) {
      ioRzp.to(`restaurant_${order.restaurantId}`).emit('new_order', buildOrderPayload(order));
    }

    logger.info(`Payment verified for order ${order.orderNumber}`);
    return res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/orders/my ───────────────────────────────────────────────────────
async function getMyOrders(req, res, next) {
  try {
    const { page = 1, limit = DEFAULT_PAGE_SIZE } = req.query;
    const pageNum  = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(parseInt(limit, 10) || DEFAULT_PAGE_SIZE, 50);
    const skip     = (pageNum - 1) * pageSize;

    const [orders, total] = await Promise.all([
      Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(pageSize).lean(),
      Order.countDocuments({ userId: req.user._id }),
    ]);

    return res.json({
      success: true,
      data: orders,
      pagination: { total, page: pageNum, limit: pageSize, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/orders/:id ──────────────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (req.user.role === 'customer' && String(order.userId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    return res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

// ── PATCH /api/orders/:id/status ─────────────────────────────────────────────
async function updateStatus(req, res, next) {
  try {
    const { status } = req.body;
    const validStatuses = Object.values(ORDER_STATUS);

    if (!status || !validStatuses.includes(status)) {
      return res.status(422).json({
        success: false,
        message: `status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.status = status;
    await order.save();   // pre-save hook pushes to statusHistory

    // Broadcast status change to order tracking room + restaurant room
    const ioUpd = req.app.get('io');
    if (ioUpd) {
      const payload = {
        orderId:     String(order._id),
        orderNumber: order.orderNumber,
        status:      order.status,
        timestamp:   new Date().toISOString(),
        estimatedDeliveryTime: order.estimatedDeliveryTime?.toISOString?.() ?? null,
      };
      ioUpd.to(`order_${order._id}`).emit('order_status_updated', payload);
      if (order.restaurantId) {
        ioUpd.to(`restaurant_${order.restaurantId}`).emit('order_status_updated', payload);
      }
    }

    logger.info(`Order ${order.orderNumber} status → ${status} (by user ${req.user._id})`);
    return res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function buildOrderPayload(order) {
  const o = order.toObject ? order.toObject() : order;
  return {
    _id:            String(o._id),
    orderNumber:    o.orderNumber,
    status:         o.status,
    items:          o.items,
    totalAmount:    o.totalAmount,
    paymentMethod:  o.paymentMethod,
    paymentStatus:  o.paymentStatus,
    createdAt:      o.createdAt,
    estimatedDeliveryTime: o.estimatedDeliveryTime,
    specialInstructions:   o.specialInstructions,
    deliveryAddress:       o.deliveryAddress,
    statusHistory:         o.statusHistory,
  };
}

module.exports = { create, verifyPayment, getMyOrders, getById, updateStatus };
