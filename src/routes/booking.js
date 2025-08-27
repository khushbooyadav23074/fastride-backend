// backend/src/routes/booking.js
import express from 'express';
import {
  calculateFareEstimate,
  createBooking, // Import the combined booking function
  getRideHistory,
  getTourHistory,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/authMiddleware.js'; // Assuming you have auth middleware

const router = express.Router();

// @route   POST /api/bookings/estimate-fare
// @desc    Calculate fare estimate for a ride or tour
// @access  Public
router.post('/estimate-fare', calculateFareEstimate);

// @route   POST /api/bookings/create
// @desc    Create a new booking (for both ride and tour)
// @access  Private (requires authentication)
router.post('/create', protect, createBooking);

// @route   GET /api/bookings/ride-history
// @desc    Get ride history for the authenticated user
// @access  Private
router.get('/ride-history', protect, getRideHistory);

// @route   GET /api/bookings/tour-history
// @desc    Get tour history for the authenticated user
// @access  Private
router.get('/tour-history', protect, getTourHistory);

export default router;
