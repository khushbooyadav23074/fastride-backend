// backend/src/controllers/userController.js
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

/**
 * @desc    Update user profile (Customer/Driver/Admin)
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  // ✅ Update allowed fields
  if (req.body.name) user.name = req.body.name;
  if (req.body.address) user.address = req.body.address; // optional: for drivers/customers
  if (req.body.phone && req.body.phone !== user.phone) {
    const phoneExists = await User.findOne({ phone: req.body.phone });
    if (phoneExists) {
      res.status(400);
      throw new Error('Phone number is already in use.');
    }
    user.phone = req.body.phone;
  }

  // ✅ Update email if unique
  if (req.body.email && req.body.email !== user.email) {
    const emailExists = await User.findOne({ email: req.body.email });
    if (emailExists) {
      res.status(400);
      throw new Error('Email is already in use.');
    }
    user.email = req.body.email;
  }

  // ✅ Password update (requires old password)
  if (req.body.password) {
    if (!req.body.oldPassword) {
      res.status(400);
      throw new Error('Old password is required to change password.');
    }

    const isMatch = await bcrypt.compare(req.body.oldPassword, user.password);
    if (!isMatch) {
      res.status(401);
      throw new Error('Old password is incorrect.');
    }

    user.password = req.body.password; // hashed in pre-save hook
  }

  // ✅ Special fields for drivers
  if (user.role === 'driver') {
    user.vehicleNumber = req.body.vehicleNumber || user.vehicleNumber;
    user.licenseNumber = req.body.licenseNumber || user.licenseNumber;
  }

  const updatedUser = await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully!',
    user: {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      role: updatedUser.role,
      vehicleNumber: updatedUser.vehicleNumber || null,
      licenseNumber: updatedUser.licenseNumber || null,
    },
  });
});

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/users
 * @access  Private/Admin
 */
const getAllUsers = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized as an admin.');
  }

  const users = await User.find({}).select('-password');

  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

export { updateUserProfile, getAllUsers };
