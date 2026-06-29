'use strict';

module.exports = {
  // OTP
  OTP_TTL_SECONDS:      300,   // 5 minutes
  OTP_LENGTH:           6,
  OTP_MAX_ATTEMPTS:     5,
  OTP_RESEND_COOLDOWN:  60,    // seconds before another OTP can be sent

  // JWT
  JWT_EXPIRY:           '7d',

  // Delivery pricing (mirrors frontend timeUtils.ts)
  DELIVERY_FEE:                40,
  FREE_DELIVERY_THRESHOLD:     399,
  GST_RATE:                    0.05,  // 5 %

  // Pagination
  DEFAULT_PAGE_SIZE:    20,
  MAX_PAGE_SIZE:        100,

  // Rate limits
  AUTH_WINDOW_MS:       15 * 60 * 1000,   // 15 min
  AUTH_MAX_REQUESTS:    10,
  OTP_WINDOW_MS:        60 * 60 * 1000,   // 1 hour
  OTP_MAX_SENDS:        5,
  API_WINDOW_MS:        15 * 60 * 1000,
  API_MAX_REQUESTS:     200,

  // Delivery
  COD_FEE: 10,   // extra charge for cash-on-delivery

  // Coupon codes
  COUPONS: {
    MEEN20:  { type: 'percent', value: 20, description: '20% off your order',      firstOrderOnly: false },
    FIRST50: { type: 'flat',    value: 50, description: '₹50 off your first order', firstOrderOnly: true  },
  },

  // Order
  ORDER_NUMBER_PREFIX:  'MK',

  // Roles
  ROLES: {
    CUSTOMER:    'customer',
    RESTAURANT:  'restaurant',
    ADMIN:       'admin',
  },

  // Order statuses
  ORDER_STATUS: {
    PENDING:          'pending',
    CONFIRMED:        'confirmed',
    PREPARING:        'preparing',
    READY:            'ready',
    OUT_FOR_DELIVERY: 'out_for_delivery',
    DELIVERED:        'delivered',
    CANCELLED:        'cancelled',
  },

  // Meal periods (mirrors frontend MealPeriod type)
  MEAL_PERIODS: ['breakfast', 'lunch', 'evening', 'dinner', 'all'],

  // Dish categories (mirrors frontend DishCategory type)
  DISH_CATEGORIES: [
    'Breakfast', 'Meals', 'Seafood', 'Biryani', 'Curries',
    'Breads', 'Kothu Parotta', 'Starters', 'Snacks', 'Beverages', 'Fried Rice',
  ],
};
