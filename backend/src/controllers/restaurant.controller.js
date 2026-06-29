'use strict';
const bcrypt     = require('bcryptjs');
const { validationResult } = require('express-validator');
const User       = require('../models/User');
const Order      = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const { generateToken } = require('../utils/generateToken');
const logger     = require('../utils/logger');
const { DEFAULT_PAGE_SIZE, ORDER_STATUS } = require('../config/constants');

// ── POST /api/restaurant/login ────────────────────────────────────────────────
async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      role:  { $in: ['restaurant', 'admin'] },
    }).select('+passwordHash');

    if (!user || !user.passwordHash) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });

    const token      = generateToken(user._id, user.role);
    const restaurant = await Restaurant.findOne().select('name isOpen').lean();

    logger.info(`Restaurant user ${user._id} logged in`);
    return res.json({
      success: true,
      token,
      user: {
        id:    user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
      restaurant: {
        id:     String(restaurant?._id ?? ''),
        name:   restaurant?.name ?? 'Meen Kudam',
        isOpen: restaurant?.isOpen ?? true,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/restaurant/orders ────────────────────────────────────────────────
// status: comma-separated list, e.g. confirmed,preparing,ready
// date:   YYYY-MM-DD  (for history; today if omitted + status filter present)
async function getOrders(req, res, next) {
  try {
    const { status, date, page = 1, limit = DEFAULT_PAGE_SIZE } = req.query;

    const filter = {};

    if (status) {
      filter.status = { $in: String(status).split(',').map(s => s.trim()) };
    }

    if (date) {
      const start = new Date(date); start.setHours(0,  0,  0,   0);
      const end   = new Date(date); end.setHours(23, 59, 59, 999);
      filter.createdAt = { $gte: start, $lte: end };
    }

    const pageNum  = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(parseInt(limit, 10) || DEFAULT_PAGE_SIZE, 100);
    const skip     = (pageNum - 1) * pageSize;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('userId', 'name phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Order.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data:    orders,
      pagination: { total, page: pageNum, limit: pageSize, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/restaurant/stats ─────────────────────────────────────────────────
async function getStats(req, res, next) {
  try {
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);

    const orders = await Order.find({ createdAt: { $gte: startOfDay } }).lean();

    const ordersToday  = orders.length;
    const revenueToday = orders
      .filter(o => o.status !== ORDER_STATUS.CANCELLED)
      .reduce((sum, o) => sum + (o.totalAmount ?? 0), 0);

    // avg prep time = avg(ready_timestamp - confirmed_timestamp) in minutes
    const prepTimes = orders
      .filter(o => [ORDER_STATUS.READY, ORDER_STATUS.OUT_FOR_DELIVERY, ORDER_STATUS.DELIVERED].includes(o.status))
      .map(o => {
        const hist          = Array.isArray(o.statusHistory) ? o.statusHistory : [];
        const confirmedEntry = hist.find(h => h.status === ORDER_STATUS.CONFIRMED);
        const readyEntry     = hist.find(h => h.status === ORDER_STATUS.READY);
        if (confirmedEntry?.timestamp && readyEntry?.timestamp) {
          return (new Date(readyEntry.timestamp) - new Date(confirmedEntry.timestamp)) / 60_000;
        }
        return null;
      })
      .filter(t => t !== null && t > 0);

    const avgPrepMin = prepTimes.length > 0
      ? Math.round(prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length)
      : 0;

    return res.json({
      success: true,
      data: { ordersToday, revenueToday, avgPrepMin },
    });
  } catch (err) {
    next(err);
  }
}

// ── PATCH /api/restaurant/toggle-open ────────────────────────────────────────
async function toggleOpen(req, res, next) {
  try {
    const { isOpen } = req.body;
    if (typeof isOpen !== 'boolean') {
      return res.status(422).json({ success: false, message: 'isOpen must be a boolean' });
    }

    const restaurant = await Restaurant.findOneAndUpdate({}, { isOpen }, { new: true });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    logger.info(`Restaurant isOpen → ${isOpen}`);
    return res.json({ success: true, data: { isOpen: restaurant.isOpen } });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, getOrders, getStats, toggleOpen };
