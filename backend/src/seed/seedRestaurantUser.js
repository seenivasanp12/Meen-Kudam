'use strict';
/**
 * Run once to create the restaurant admin user and ensure isOpen is set.
 *   node src/seed/seedRestaurantUser.js
 *
 * Credentials:  admin@meenkudam.com  /  Meenkudam@2024
 */
require('dotenv').config();
const bcrypt      = require('bcryptjs');
const connectDB   = require('../config/db');
const User        = require('../models/User');
const Restaurant  = require('../models/Restaurant');

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash('Meenkudam@2024', 12);

  const user = await User.findOneAndUpdate(
    { email: 'admin@meenkudam.com' },
    {
      $set: {
        name:         'Meen Kudam Kitchen',
        email:        'admin@meenkudam.com',
        phone:        '+910000000001',   // internal dummy — satisfies unique/format constraint
        role:         'restaurant',
        passwordHash,
        isVerified:   true,
        isActive:     true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`✓ Restaurant user ready: admin@meenkudam.com / Meenkudam@2024  (id: ${user._id})`);

  // Ensure every restaurant document has an isOpen field
  const result = await Restaurant.updateMany(
    { isOpen: { $exists: false } },
    { $set: { isOpen: true } }
  );
  if (result.modifiedCount > 0) {
    console.log(`✓ Added isOpen=true to ${result.modifiedCount} restaurant document(s)`);
  }

  process.exit(0);
}

seed().catch(err => { console.error('Seed failed:', err); process.exit(1); });
