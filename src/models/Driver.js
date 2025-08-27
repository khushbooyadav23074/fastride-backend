// backend/src/models/Driver.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const driverSchema = mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, minlength: 6 }, // Password for driver login
    licenseNumber: { type: String, required: true, unique: true, trim: true },
    vehicleType: { type: String, required: true, enum: ['Sedan', 'SUV', 'Auto', 'Luxury', 'Bike'] },
    vehicleModel: { type: String, required: true },
    vehicleNumber: { type: String, required: true, unique: true, trim: true },
    isVerified: { type: Boolean, default: false }, // Admin verifies documents, etc.
    isActive: { type: Boolean, default: false }, // Driver's toggle for availability
    currentLocation: { // For real-time tracking (GeoJSON Point)
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0], index: '2dsphere' }, // [longitude, latitude]
    },
    ratings: [{ // Array of ratings given by users
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, maxlength: 250 }
    }],
    averageRating: { type: Number, default: 0, min: 0, max: 5 }, // Calculated average rating
    totalRides: { type: Number, default: 0 },
    // You might add fields for document uploads (e.g., license copy, vehicle registration copy)
    // documentUploads: {
    //   license: { type: String }, // URL to uploaded document
    //   vehicleRC: { type: String },
    //   // ...
    // },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook for password hashing
driverSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare password
driverSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const Driver = mongoose.model('Driver', driverSchema);

export default Driver;