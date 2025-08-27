// backend/src/middlewares/authMiddleware.js
import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js'; // Assuming User model for authentication

// --- CHANGE: Use process.env.JWT_SECRET directly ---
// Remove: import config from '../config/config.js';
// Access: process.env.JWT_SECRET instead of config.jwtSecret

const protect = asyncHandler(async (req, res, next) => {
    let token;

    // Check if authorization header exists and starts with 'Bearer'
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header (e.g., "Bearer TOKEN")
            token = req.headers.authorization.split(' ')[1];

            // Verify token using JWT secret from environment variables
            const decoded = jwt.verify(token, process.env.JWT_SECRET); // --- CHANGED HERE ---

            // Find the user by ID from the token payload and attach to request object
            // Exclude password field for security
            req.user = await User.findById(decoded.id).select('-password');

            // If user is not found (e.g., deleted), throw an error
            if (!req.user) {
                res.status(401);
                throw new Error('Not authorized, user not found.');
            }

            next(); // Proceed to the next middleware or route handler
        } catch (error) {
            console.error('Token verification failed:', error.message);
            res.status(401); // Unauthorized
            throw new Error('Not authorized, token failed or invalid.');
        }
    }

    // If no token is provided
    if (!token) {
        res.status(401);
        throw new Error('Not authorized, no token provided.');
    }
});

// Middleware to check if user is an admin (example)
const admin = (req, res, next) => {
    // --- IMPORTANT: Ensure your User model has a 'role' field, e.g., type: String, default: 'user' ---
    if (req.user && req.user.role === 'admin') {
        next(); // User is an admin, proceed
    } else {
        res.status(403); // Forbidden
        throw new Error('Not authorized as an admin.');
    }
};

export { protect, admin };