// backend/src/models/Ride.js
import mongoose from 'mongoose';

const rideSchema = mongoose.Schema(
  {
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User', // Refers to your User model
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Assuming drivers are also Users, or a separate Driver model
      default: null, // Driver assigned later
    },
    pickupLocation: {
      address: { type: String, required: true },
      latitude: { type: Number, required: false }, // Optional, for map display
      longitude: { type: Number, required: false }, // Optional, for map display
    },
    dropoffLocation: {
      address: { type: String, required: true },
      latitude: { type: Number, required: false },
      longitude: { type: Number, required: false },
    },
    serviceType: {
      type: String,
      required: true,
      enum: ['airport-pickup', 'outstation-trip', 'local'], // Added 'local' for standard rides
    },
    pickupDate: {
      type: Date, // For exact date/time
      required: true,
    },
    pickupTime: {
      type: String, // Store as HH:MM string
      required: true,
    },
    // Actual pickup and dropoff times for logging and billing
    actualPickupTime: {
      type: Date,
      default: null,
    },
    actualDropoffTime: {
      type: Date,
      default: null,
    },
    tripType: { // For outstation, e.g., 'one-way', 'round-trip'
      type: String,
      enum: ['one-way', 'round-trip'],
      required: function() { return this.serviceType === 'outstation-trip'; },
    },
    returnDate: { // For round-trip outstation
      type: Date,
      required: function() { return this.serviceType === 'outstation-trip' && this.tripType === 'round-trip'; },
    },
    vehicleType: {
      type: String,
      enum: ['sedan', 'suv', 'prime', 'mini', 'auto', 'luxury'], // Example vehicle types, added 'luxury'
      default: 'sedan',
    },
    // Vehicle details for the assigned driver, denormalized for easy access
    driverVehicle: {
        make: { type: String },
        model: { type: String },
        licensePlate: { type: String },
        color: { type: String },
    },
    passengers: {
      type: Number,
      required: true,
      min: 1,
    },
    luggageCount: {
      type: Number,
      default: 0,
    },
    fare: {
      type: Number,
      required: true,
    },
    // More detailed fare breakup
    fareDetails: {
        baseFare: { type: Number, default: 0 },
        distanceCharge: { type: Number, default: 0 },
        timeCharge: { type: Number, default: 0 },
        surgeMultiplier: { type: Number, default: 1 },
        discounts: { type: Number, default: 0 },
        tax: { type: Number, default: 0 },
        totalFare: { type: Number, required: true, default: 0 }, // Should match 'fare' or be derived
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi', 'wallet'], // Example payment methods, added 'wallet'
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partial-paid'], // Added 'partial-paid'
      default: 'pending',
    },
    paymentIntentId: { // For tracking payment gateway transactions
        type: String,
        default: null,
    },
    status: {
      type: String,
      enum: [
        'pending',       // Rider requested, no driver assigned yet
        'searching',     // System is looking for a driver
        'accepted',      // Driver accepted the ride
        'driver-on-the-way', // Driver is en route to pickup
        'arrived-at-pickup', // Driver has arrived at pickup location
        'started',       // Ride has commenced
        'completed',     // Ride finished successfully
        'cancelled',     // Ride cancelled by rider or driver
        'no-driver-found', // No driver accepted the ride within a timeout
        'failed',        // General failure (e.g., payment issue)
      ],
      default: 'pending',
    },
    bookingId: { // A unique identifier for the booking
      type: String,
      required: true,
      unique: true,
    },
    distanceTraveled: { // In kilometers or miles
        type: Number,
        default: 0,
    },
    tripDuration: { // In minutes
        type: Number,
        default: 0,
    },
    // Optional fields for driver notes, cancellation reasons, etc.
    driverNotes: { type: String },
    cancellationReason: { type: String },
    cancelledBy: { // Who cancelled the ride
        type: String,
        enum: ['rider', 'driver', 'system'],
        default: null,
    },
    cancellationFee: {
        type: Number,
        default: 0,
    },
    riderRating: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
    },
    driverRating: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

const Ride = mongoose.model('Ride', rideSchema);

export default Ride;