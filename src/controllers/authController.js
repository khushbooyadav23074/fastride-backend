import asyncHandler from 'express-async-handler';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import sendEmail from '../utils/sendEmail.js';

/**
 * @desc Register new user
 * @route POST /api/auth/register
 */
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, vehicleType, licensePlate } = req.body;

  if (!name || !email || !phone || !password) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }

  // Check existing user
  const userExists = await User.findOne({ $or: [{ email }, { phone }] });
  if (userExists) {
    return res.status(400).json({ success: false, message: 'User already exists with this email or phone.' });
  }

  // Validate role
  let userRole = role;
  if (!userRole || !['rider', 'driver', 'admin'].includes(userRole)) {
    userRole = 'rider'; // Default to rider
  }

  // If registering as driver, require vehicleType and licensePlate
  let userData = { name, email, phone, password, role: userRole };
  if (userRole === 'driver') {
    if (!vehicleType || !licensePlate) {
      return res.status(400).json({ success: false, message: 'Vehicle type and license plate are required for driver registration.' });
    }
    userData.vehicleType = vehicleType;
    userData.licensePlate = licensePlate;
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  userData.password = await bcrypt.hash(password, salt);

  const user = await User.create(userData);

  if (user) {
    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        vehicleType: user.vehicleType || null,
        licensePlate: user.licensePlate || null,
      },
      token: generateToken(user._id),
    });
  } else {
    res.status(400).json({ success: false, message: 'Invalid user data.' });
  }
});

/**
 * @desc Login user
 * @route POST /api/auth/login
 */
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email });

  if (user && (await bcrypt.compare(password, user.password))) {
    res.json({
      success: true,
      message: 'Login successful!',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      token: generateToken(user._id),
    });
  } else {
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
});

/**
 * @desc Google login
 * @route POST /api/auth/google
 */
const googleLogin = asyncHandler(async (req, res) => {
  const { name, email, sub } = req.body;

  if (!email || !sub) {
    return res.status(400).json({ success: false, message: 'Invalid Google login payload.' });
  }

  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      name,
      email,
      password: await bcrypt.hash(sub, 10), // hashed Google sub
      isGoogleAccount: true,
      role: 'customer',
    });
  }

  res.json({
    success: true,
    message: 'Google login successful!',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token: generateToken(user._id),
  });
});

/**
 * @desc Facebook login
 * @route POST /api/auth/facebook
 */
const facebookLogin = asyncHandler(async (req, res) => {
  const { name, email, id } = req.body;

  if (!email || !id) {
    return res.status(400).json({ success: false, message: 'Invalid Facebook login payload.' });
  }

  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      name,
      email,
      password: await bcrypt.hash(id, 10),
      isFacebookAccount: true,
      role: 'customer',
    });
  }

  res.json({
    success: true,
    message: 'Facebook login successful!',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token: generateToken(user._id),
  });
});

/**
 * @desc Request password reset
 * @route POST /api/auth/forgot-password
 */
const requestPasswordReset = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found with this email.' });
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save();

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const message = `You requested a password reset. Click below:\n\n${resetUrl}`;

  try {
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      text: message,
    });
    res.json({ success: true, message: 'Password reset email sent!' });
  } catch (error) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    res.status(500).json({ success: false, message: 'Email could not be sent.' });
  }
});

/**
 * @desc Reset password
 * @route PUT /api/auth/reset-password/:token
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired token.' });
  }

  user.password = await bcrypt.hash(password, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.json({ success: true, message: 'Password reset successful!' });
});

/**
 * @desc Get user profile
 * @route GET /api/auth/profile
 */
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');

  if (user) {
    res.json({ success: true, user });
  } else {
    res.status(404).json({ success: false, message: 'User not found.' });
  }
});

export {
  registerUser,
  loginUser,
  googleLogin,
  facebookLogin,
  requestPasswordReset,
  resetPassword,
  getUserProfile,
};
