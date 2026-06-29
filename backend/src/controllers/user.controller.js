'use strict';
const { validationResult } = require('express-validator');
const User = require('../models/User');

async function getProfile(req, res) {
  return res.json({ success: true, data: req.user });
}

async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { name, email, fcmToken } = req.body;
    const update = {};
    if (name !== undefined)     update.name     = name;
    if (email !== undefined)    update.email    = email;
    if (fcmToken !== undefined) update.fcmToken = fcmToken;

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true });
    return res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

async function addAddress(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { label, street, city, pincode, landmark, lat, lng, isDefault } = req.body;

    const user = await User.findById(req.user._id);

    // If new address is default, clear others
    if (isDefault) {
      user.addresses.forEach(a => { a.isDefault = false; });
    }

    user.addresses.push({ label, street, city, pincode, landmark, lat, lng, isDefault: !!isDefault });

    // If it's the first address, make it default automatically
    if (user.addresses.length === 1) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    return res.status(201).json({ success: true, data: user.addresses });
  } catch (err) {
    next(err);
  }
}

async function removeAddress(req, res, next) {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);

    const index = user.addresses.findIndex(a => String(a._id) === addressId);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    const wasDefault = user.addresses[index].isDefault;
    user.addresses.splice(index, 1);

    // Reassign default if we removed the default address
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    return res.json({ success: true, data: user.addresses });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile, addAddress, removeAddress };
