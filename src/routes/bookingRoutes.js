// backend/src/routes/bookingRoutes.js
import express from 'express';
import {
    calculateFareEstimate,
    createBooking,
    getRideHistory,
    getTourHistory,
    findNearbyDrivers,
    acceptRide,     // <<<<<<<<<<<<<<< NEW IMPORT
    rejectRide,     // <<<<<<<<<<<<<<< NEW IMPORT
    updateRideStatus, // <<<<<<<<<<<<<<< NEW IMPORT
    getRideById,    // <<<<<<<<<<<<<<< NEW IMPORT
    getTourById,    // <<<<<<<<<<<<<<< NEW IMPORT
} from '../controllers/bookingController.js';

import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public routes (e.g., fare estimation that might be public before login)
router.post('/estimate-fare', calculateFareEstimate);

// Protected routes - all routes below this line will require authentication
router.use(protect);

// Booking creation and history for riders/users
router.post('/create', createBooking); // Unified endpoint for ride/tour creation
router.get('/ride-history', getRideHistory);
router.get('/tour-history', getTourHistory);

// Specific booking details (for both rider and driver)
router.get('/ride/:id', getRideById); // Get a specific ride by ID
router.get('/tour/:id', getTourById); // Get a specific tour by ID

// Driver-specific actions for rides
// @route   POST /api/bookings/find-drivers
// @desc    Find nearby available drivers for a ride request and calculate ETA
// @access  Private (Rider only)
router.post('/find-drivers', findNearbyDrivers);

// @route   PUT /api/bookings/:rideId/accept
// @desc    Driver accepts a ride request
// @access  Private (Driver only)
router.put('/:rideId/accept', acceptRide); // Using PUT for state change

// @route   PUT /api/bookings/:rideId/reject
// @desc    Driver rejects a ride request
// @access  Private (Driver only)
router.put('/:rideId/reject', rejectRide); // Using PUT for state change

// @route   PUT /api/bookings/:rideId/status
// @desc    Driver or Rider can update ride status
// @access  Private (Driver/Rider only)
router.put('/:rideId/status', updateRideStatus); // For general status updates (e.g., started, completed, cancelled)

export default router;