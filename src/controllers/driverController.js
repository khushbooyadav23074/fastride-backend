// backend/src/controllers/driverController.js
import asyncHandler from 'express-async-handler';
import Driver from '../models/Driver.js';
import bcrypt from 'bcryptjs';

/**
 * @desc    Register a new driver (application flow)
 * @route   POST /api/drivers/register
 * @access  Public
 */
const registerDriver = asyncHandler(async (req, res) => {
  const { name, email, phone, licenseNumber, vehicleType, vehicleModel, vehicleNumber, password } = req.body;

  // ✅ Basic validation
  if (!name || !email || !phone || !licenseNumber || !vehicleType || !vehicleModel || !vehicleNumber || !password) {
    res.status(400);
    throw new Error('Please fill all required fields for driver registration.');
  }

  // ✅ Check if driver already exists
  const driverExists = await Driver.findOne({
    $or: [{ email }, { phone }, { licenseNumber }, { vehicleNumber }],
  });

  if (driverExists) {
    res.status(400);
    throw new Error('Driver with this email, phone, license, or vehicle already exists.');
  }

  // ✅ Hash password before saving
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // ✅ Create driver application (unverified by default)
  const driver = await Driver.create({
    name,
    email,
    phone,
    licenseNumber,
    vehicleType,
    vehicleModel,
    vehicleNumber,
    password: hashedPassword,
    isVerified: false, // Admin must verify
    isActive: false,   // Driver must toggle once verified
  });

  res.status(201).json({
    success: true,
    message: 'Driver registration successful. Your application is under review.',
    driverId: driver._id,
  });
});


/**
 * @desc    Get driver profile
 * @route   GET /api/drivers/profile
 * @access  Private (Driver only)
 */
const getDriverProfile = asyncHandler(async (req, res) => {
  const driver = await Driver.findById(req.driver._id).select('-password');

  if (!driver) {
    res.status(404);
    throw new Error('Driver not found.');
  }

  res.status(200).json({
    success: true,
    driver,
  });
});


/**
 * @desc    Toggle driver availability
 * @route   PUT /api/drivers/toggle-availability
 * @access  Private (Driver only)
 */
const toggleDriverAvailability = asyncHandler(async (req, res) => {
  const driver = await Driver.findById(req.driver._id);

  if (!driver) {
    res.status(404);
    throw new Error('Driver not found.');
  }

  if (!driver.isVerified) {
    res.status(403);
    throw new Error('Your account is not verified by admin yet.');
  }

  driver.isActive = !driver.isActive;
  await driver.save();

  res.status(200).json({
    success: true,
    message: `Driver is now ${driver.isActive ? 'Available for rides' : 'Inactive'}.`,
    isActive: driver.isActive,
  });
});


/**
 * @desc    Admin verifies driver (approve/reject)
 * @route   PUT /api/drivers/:id/verify
 * @access  Private/Admin
 */
const verifyDriver = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized. Admin access only.');
  }

  const driver = await Driver.findById(req.params.id);

  if (!driver) {
    res.status(404);
    throw new Error('Driver not found.');
  }

  driver.isVerified = true;
  await driver.save();

  res.status(200).json({
    success: true,
    message: 'Driver verified successfully!',
    driver: {
      _id: driver._id,
      name: driver.name,
      email: driver.email,
      phone: driver.phone,
      vehicleNumber: driver.vehicleNumber,
      isVerified: driver.isVerified,
    },
  });
});

export { registerDriver, getDriverProfile, toggleDriverAvailability, verifyDriver };
