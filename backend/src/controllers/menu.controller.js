'use strict';
const MenuItem = require('../models/MenuItem');
const { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } = require('../config/constants');

async function getAll(req, res, next) {
  try {
    const {
      mealPeriod, category, isVeg, search,
      page = 1, limit = DEFAULT_PAGE_SIZE,
      sortBy = 'sortOrder',
    } = req.query;

    const filter = { isAvailable: true };

    if (mealPeriod && mealPeriod !== 'all') {
      filter.$or = [{ mealPeriod }, { mealPeriod: 'all' }];
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (isVeg === 'true') {
      filter.isVeg = true;
    }
    if (search) {
      filter.$text = { $search: search };
    }

    const sortMap = {
      popular:    { isBestseller: -1, reviewCount: -1 },
      price_asc:  { price: 1 },
      price_desc: { price: -1 },
      rating:     { rating: -1 },
      sortOrder:  { sortOrder: 1 },
    };
    const sort = sortMap[sortBy] || sortMap.sortOrder;

    const pageNum  = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(parseInt(limit, 10) || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const skip     = (pageNum - 1) * pageSize;

    const [items, total] = await Promise.all([
      MenuItem.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
      MenuItem.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: items,
      pagination: {
        total,
        page:       pageNum,
        limit:      pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const item = await MenuItem.findOne({
      $or: [{ _id: req.params.id.match(/^[0-9a-fA-F]{24}$/) ? req.params.id : null }, { itemCode: req.params.id }],
      isAvailable: true,
    }).lean();

    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }
    return res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getById };
