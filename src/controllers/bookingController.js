// backend/src/controllers/bookingController.js

import asyncHandler from 'express-async-handler'; // Import asyncHandler for error handling
import Ride from '../models/Ride.js'; // Assuming you have a Ride model
import User from '../models/User.js'; // Assuming you have a User model for rider/driver info

// @desc    Request a new ride/booking
// @route   POST /api/bookings/request
// @access  Private (Rider)
const createBooking = asyncHandler(async (req, res) => { // Renamed from requestBooking
  const { pickupLocation, dropoffLocation, fare, paymentMethod } = req.body;
  const rider = req.user._id; // Assuming user info is available from auth middleware

  if (!pickupLocation || !dropoffLocation || !fare || !paymentMethod) {
    res.status(400);
    throw new Error('Please fill all required fields: pickup, dropoff, fare, payment method');
  }

  try {
    const newRide = await Ride.create({
      rider,
      pickupLocation: {
        type: 'Point',
        coordinates: [pickupLocation.longitude, pickupLocation.latitude], // [longitude, latitude]
        address: pickupLocation.address
      },
      dropoffLocation: {
        type: 'Point',
        coordinates: [dropoffLocation.longitude, dropoffLocation.latitude], // [longitude, latitude]
        address: dropoffLocation.address
      },
      fare,
      paymentMethod,
      status: 'pending', // Initial status
    });

    // Access the Socket.IO instance from the Express app
    const io = req.app.get('socketio');
    if (io) {
      // Emit to all connected drivers that a new ride request is available
      io.emit('newRideRequest', {
        rideId: newRide._id,
        pickup: newRide.pickupLocation.address,
        dropoff: newRide.dropoffLocation.address,
        fare: newRide.fare,
        riderId: newRide.rider,
        riderName: req.user.name, // Assuming rider's name is in req.user
        riderPhone: req.user.phone, // Assuming rider's phone is in req.user
      });
      console.log(`Socket.IO: Emitted 'newRideRequest' for ride ${newRide._id}`);
    } else {
      console.warn('Socket.IO instance not found in app.get("socketio").');
    }

    res.status(201).json({
      message: 'Ride requested successfully',
      ride: newRide,
    });
  } catch (error) {
    console.error('Error requesting booking:', error.message);
    res.status(500);
    throw new Error('Failed to request ride: ' + error.message);
  }
});

// @desc    Get all bookings for a user (rider or driver)
// @route   GET /api/bookings/mybookings
// @access  Private (Rider/Driver)
const getMyBookings = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Find rides where the user is either the rider or the driver
  const bookings = await Ride.find({
    $or: [{ rider: userId }, { driver: userId }],
  })
    .populate('rider', 'name phone') // Populate rider details
    .populate('driver', 'name phone'); // Populate driver details

  res.status(200).json(bookings);
});

// @desc    Get a single booking by ID
// @route   GET /api/bookings/:id
// @access  Private (Rider/Driver)
const getRideById = asyncHandler(async (req, res) => { // Renamed from getBookingById
  const booking = await Ride.findById(req.params.id)
    .populate('rider', 'name phone')
    .populate('driver', 'name phone');

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  // Ensure only authorized users (rider or driver) can view the booking
  if (
    booking.rider.toString() !== req.user._id.toString() &&
    (booking.driver && booking.driver.toString() !== req.user._id.toString())
  ) {
    res.status(401);
    throw new Error('Not authorized to view this booking');
  }

  res.status(200).json(booking);
});


// @desc    Update booking status (e.g., driver accepts, ride started, completed)
// @route   PUT /api/bookings/:id/status
// @access  Private (Driver/Rider)
const updateRideStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const { id: rideId } = req.params;
  const userId = req.user._id; // User performing the update

  const ride = await Ride.findById(rideId);

  if (!ride) {
    res.status(404);
    throw new Error('Ride not found');
  }

  // Basic authorization: Only the assigned driver or the rider can update status (with specific limitations)
  const isRider = ride.rider.toString() === userId.toString();
  const isDriver = ride.driver && ride.driver.toString() === userId.toString();

  // Define allowed status transitions and who can make them
  let allowed = false;
  if (isRider && status === 'accepted' && ride.status === 'pending') {
    res.status(403);
    throw new Error('Riders cannot accept rides. Only drivers can accept a pending ride.');
  } else if (isDriver && status === 'accepted' && ride.status === 'pending') {
    allowed = true; // Driver accepts a pending ride
    ride.driver = userId; // Assign driver to the ride
  } else if (isDriver && ['driver-on-the-way', 'arrived-at-pickup', 'started'].includes(status) &&
             ['accepted', 'driver-on-the-way', 'arrived-at-pickup'].includes(ride.status)) {
    allowed = true; // Driver updating progress
  } else if (isRider && status === 'cancelled' && ['pending', 'accepted', 'driver-on-the-way'].includes(ride.status)) {
    allowed = true; // Rider cancels
  } else if (isDriver && status === 'completed' && ride.status === 'started') {
    allowed = true; // Driver completes
  } else if (isDriver && status === 'cancelled' && ['pending', 'accepted', 'driver-on-the-way', 'arrived-at-pickup', 'started'].includes(ride.status)) {
    allowed = true; // Driver cancels
  }

  if (!allowed) {
    res.status(403);
    throw new Error('Not authorized or invalid status transition');
  }

  ride.status = status;
  await ride.save();

  // Access the Socket.IO instance
  const io = req.app.get('socketio');
  if (io) {
    // Emit updates to the specific ride room
    io.to(rideId).emit('rideStatusUpdate', { rideId: ride._id, status: ride.status });

    // If driver accepted, inform the rider
    if (status === 'accepted' && ride.driver) {
      // Find the driver's details to send to the rider
      const driverDetails = await User.findById(ride.driver, 'name phone');
      io.to(ride.rider.toString()).emit('rideAccepted', {
        rideId: ride._id,
        driverInfo: {
          id: driverDetails._id,
          name: driverDetails.name,
          phone: driverDetails.phone,
        }
      });
      console.log(`Socket.IO: Emitted 'rideAccepted' to rider ${ride.rider}`);
    }
    console.log(`Socket.IO: Emitted 'rideStatusUpdate' for ride ${ride._id} to status ${ride.status}`);
  } else {
    console.warn('Socket.IO instance not found in app.get("socketio").');
  }

  res.status(200).json({
    message: `Ride status updated to ${status}`,
    ride,
  });
});

// @desc    Driver accepts a pending ride
// @route   PUT /api/bookings/:id/accept
// @access  Private (Driver)
const acceptRide = asyncHandler(async (req, res) => {
  const { id: rideId } = req.params;
  const driverId = req.user._id;

  const ride = await Ride.findById(rideId);

  if (!ride) {
    res.status(404);
    throw new Error('Ride not found');
  }

  if (ride.status !== 'pending') {
    res.status(400);
    throw new Error('Ride is not in pending status');
  }

  // Assign driver and update status
  ride.driver = driverId;
  ride.status = 'accepted';
  await ride.save();

  // Access the Socket.IO instance
  const io = req.app.get('socketio');
  if (io) {
    // Notify the rider that their ride has been accepted
    io.to(ride.rider.toString()).emit('rideAccepted', {
      rideId: ride._id,
      driverId: ride.driver,
      // You might want to send driver's name/contact here
      message: 'Your ride has been accepted!',
    });

    // Optionally, notify other drivers that this request is no longer available
    io.emit('rideRequestTaken', { rideId: ride._id, message: 'This ride request has been accepted by another driver.' });

    console.log(`Socket.IO: Driver ${driverId} accepted ride ${rideId}`);
  } else {
    console.warn('Socket.IO instance not found in app.get("socketio").');
  }

  res.status(200).json({
    message: 'Ride accepted successfully',
    ride,
  });
});

// @desc    Driver rejects a pending ride
// @route   PUT /api/bookings/:id/reject
// @access  Private (Driver)
const rejectRide = asyncHandler(async (req, res) => {
  const { id: rideId } = req.params;
  const driverId = req.user._id;

  const ride = await Ride.findById(rideId);

  if (!ride) {
    res.status(404);
    throw new Error('Ride not found');
  }

  if (ride.status !== 'pending') {
    res.status(400);
    throw new Error('Only pending rides can be rejected.');
  }

  // Driver can reject a pending ride. Status goes back to 'pending' or 'rejected-by-driver'
  // For now, let's just mark it as rejected by this specific driver and keep it pending for others
  // Or, if you want to remove it from the pool, you'd update its status more definitively.
  // For this placeholder, we'll keep it simple and just acknowledge the rejection.
  ride.status = 'rejected-by-driver'; // A new status might be useful here
  await ride.save();

  // Access the Socket.IO instance
  const io = req.app.get('socketio');
  if (io) {
    // Notify the rider that their ride was rejected by a driver
    io.to(ride.rider.toString()).emit('rideRejected', {
      rideId: ride._id,
      driverId: driverId,
      message: 'Your ride request was rejected by a driver. Searching for another driver...',
    });

    // Optionally, emit to other drivers that this driver rejected it
    console.log(`Socket.IO: Driver ${driverId} rejected ride ${rideId}`);
  } else {
    console.warn('Socket.IO instance not found in app.get("socketio").');
  }

  res.status(200).json({
    message: 'Ride rejected successfully',
    ride,
  });
});


// @desc    Calculate fare estimate for a ride
// @route   POST /api/bookings/fare-estimate
// @access  Public (or Private if logged in rider)
const calculateFareEstimate = asyncHandler(async (req, res) => {
  const { pickupLocation, dropoffLocation } = req.body;

  if (!pickupLocation || !dropoffLocation) {
    res.status(400);
    throw new Error('Pickup and dropoff locations are required for fare estimate.');
  }

  // --- Placeholder Fare Calculation Logic ---
  // In a real application, you'd use a more sophisticated method:
  // 1. Calculate distance between pickup and dropoff coordinates (e.g., Haversine formula).
  // 2. Factor in base fare, per-kilometer rate, per-minute rate.
  // 3. Consider real-time factors: surge pricing, traffic conditions.
  // 4. Potentially use a third-party mapping/pricing API.

  // For now, a very simple placeholder based on distance
  const BASE_FARE = 50; // Example base fare in your local currency
  const PER_KM_RATE = 15; // Example rate per kilometer

  // Dummy distance calculation (replace with real calculation using coordinates)
  // For simplicity, let's assume a fixed distance for this placeholder or a simple random one
  const dummyDistanceKm = Math.random() * (20 - 5) + 5; // Random distance between 5 and 20 km

  const estimatedFare = BASE_FARE + (dummyDistanceKm * PER_KM_RATE);
  // Round to nearest integer or specific decimal places
  const roundedFare = Math.round(estimatedFare / 5) * 5; // Round to nearest 5 units

  res.status(200).json({
    message: 'Fare estimate calculated successfully',
    pickupLocation,
    dropoffLocation,
    estimatedDistanceKm: dummyDistanceKm.toFixed(2),
    estimatedFare: roundedFare,
    currency: 'INR', // Example currency
  });
});

// @desc    Find nearby available drivers
// @route   GET /api/bookings/nearby-drivers
// @access  Private (Rider)
const findNearbyDrivers = asyncHandler(async (req, res) => {
  const { latitude, longitude, radiusKm = 10 } = req.query; // Default radius of 10km

  if (!latitude || !longitude) {
    res.status(400);
    throw new Error('Latitude and longitude are required to find nearby drivers.');
  }

  // Convert radius from kilometers to meters for MongoDB's $nearSphere
  const radiusMeters = parseFloat(radiusKm) * 1000;

  try {
    // Find drivers who are currently available and have their location updated
    // This assumes:
    // 1. You have a 'User' model with a 'location' field (GeoJSON Point)
    // 2. You have a 'role' field in User model (e.g., 'driver')
    // 3. You have an 'isAvailable' field for drivers
    // 4. You have a geospatial index on the 'location' field in your User schema.
    //    (e.g., UserSchema.index({ location: '2dsphere' });)

    const nearbyDrivers = await User.find({
      role: 'driver',
      isAvailable: true, // Assuming drivers set their availability
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)], // [longitude, latitude]
          },
          $maxDistance: radiusMeters,
        },
      },
    }).select('-password -role -__v -createdAt -updatedAt'); // Exclude sensitive fields

    if (nearbyDrivers.length === 0) {
      return res.status(200).json({ message: 'No available drivers found nearby.', drivers: [] });
    }

    res.status(200).json({
      message: 'Nearby drivers found successfully',
      drivers: nearbyDrivers,
    });
  } catch (error) {
    console.error('Error finding nearby drivers:', error.message);
    res.status(500);
    throw new Error('Failed to find nearby drivers: ' + error.message);
  }
});

// @desc    Get user's ride history
// @route   GET /api/bookings/history
// @access  Private (Rider)
const getRideHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Find completed rides where the user is the rider
  const rideHistory = await Ride.find({
    rider: userId,
    status: 'completed' // Assuming 'completed' status indicates history
  })
    .sort({ createdAt: -1 }) // Sort by most recent first
    .populate('driver', 'name phone'); // Populate driver details

  res.status(200).json(rideHistory);
});

// @desc    Get a single tour by ID (Placeholder for a "tour" related function)
// @route   GET /api/tours/:id (Example route)
// @access  Private (or Public, depending on your tour module)
const getTourById = asyncHandler(async (req, res) => {
  // This is a placeholder function. You'll need to implement actual logic
  // to fetch tour details, likely from a 'Tour' model if you have one.
  const tourId = req.params.id;
  
  // Example: Assuming you might have a Tour model
  // const tour = await Tour.findById(tourId); 

  // For now, returning a dummy response
  res.status(200).json({
    message: `Details for tour ${tourId} (This is a placeholder function).`,
    tourId: tourId,
    details: 'Implement your tour fetching logic here.'
  });
});

// @desc    Get user's tour history (Placeholder)
// @route   GET /api/tours/history (Example route)
// @access  Private (Rider)
const getTourHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // This is a placeholder for fetching tour history.
  // In a real application, you would query a 'TourBooking' or 'Tour' model
  // associated with the user and filter by status (e.g., 'completed').

  // For now, returning a dummy array
  res.status(200).json({
    message: `User ${userId}'s tour history (This is a placeholder function).`,
    tours: [
      { id: 'tour1', name: 'City Sightseeing', date: '2025-07-01', status: 'completed' },
      { id: 'tour2', name: 'Mountain Adventure', date: '2025-06-15', status: 'completed' },
    ]
  });
});


// Export all controller functions
export {
  createBooking,
  getMyBookings,
  getRideById,
  updateRideStatus,
  acceptRide,
  rejectRide, // Export the new function
  calculateFareEstimate,
  findNearbyDrivers,
  getRideHistory,
  getTourById,
  getTourHistory,
};
