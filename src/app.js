// backend/src/app.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { Server } from 'socket.io';

import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

import User from './models/User.js';
import Ride from './models/Ride.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
    }
});

// Connect DB
connectDB();

// Middlewares
app.use(express.json());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));

// Attach socket.io to app
app.set('socketio', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/users', userRoutes);

// Root test route
app.get('/', (req, res) => {
    res.send('Welcome to the Ride & Tour Booking API (HTTP)!');
});

// Socket.io events
io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('joinUserRoom', (userId) => {
        if (userId) {
            socket.join(userId);
            console.log(`Socket ${socket.id} joined user room: ${userId}`);
        }
    });

    socket.on('joinRideRoom', async (rideId) => {
        if (!rideId) return;
        socket.join(rideId);

        try {
            const ride = await Ride.findById(rideId)
                .populate('rider', 'name phone')
                .populate('driver', 'name phone');

            if (ride) {
                socket.emit('currentRideStatus', {
                    rideId: ride._id,
                    status: ride.status,
                    pickupLocation: ride.pickupLocation,
                    dropoffLocation: ride.dropoffLocation,
                    driverInfo: ride.driver || null,
                    riderInfo: ride.rider || null
                });
            }
        } catch (error) {
            console.error(`Error fetching ride ${rideId}:`, error.message);
        }
    });

    socket.on('driverLocationUpdate', async (data) => {
        const { driverId, rideId, latitude, longitude } = data;

        if (!driverId || !rideId || typeof latitude !== 'number' || typeof longitude !== 'number') {
            return console.error('Invalid driver location update payload');
        }

        try {
            // Update driver location
            await User.findByIdAndUpdate(
                driverId,
                {
                    $set: {
                        currentLocation: { type: 'Point', coordinates: [longitude, latitude] },
                        isAvailable: true
                    }
                },
                { new: true }
            );

            // Emit update to ride room
            const ride = await Ride.findById(rideId);
            if (ride && ['accepted', 'driver-on-the-way', 'arrived-at-pickup', 'in-progress'].includes(ride.status)) {
                io.to(rideId).emit('rideLocationUpdate', {
                    rideId,
                    driverId,
                    latitude,
                    longitude,
                    timestamp: new Date().toISOString()
                });
            }
        } catch (error) {
            console.error('Error updating driver location:', error.message);
        }
    });

    socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);
    });
});

// Error middlewares
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`HTTP Server running on port ${PORT}`));
