// backend/src/models/Tour.js
import mongoose from 'mongoose';

const tourSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User', // Refers to your User model
    },
    guide: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Assuming guides are also Users, or a separate Guide model
      default: null, // Guide assigned later
    },
    tourPackageName: {
      type: String,
      required: true,
    },
    tourDate: {
      type: Date,
      required: true,
    },
    numberOfPassengers: {
      type: Number,
      required: true,
      min: 1,
    },
    totalPrice: { // Renamed from 'fare' to 'totalPrice' for clarity in tours
      type: Number,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    notes: { // Any special requests or notes from the user
      type: String,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    bookingId: { // A unique identifier for the booking
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

const Tour = mongoose.model('Tour', tourSchema);

export default Tour;