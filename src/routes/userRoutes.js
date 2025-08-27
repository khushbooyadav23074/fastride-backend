// backend/src/routes/userRoutes.js
import express from 'express';
import { updateUserProfile, getAllUsers } from '../controllers/userController.js';
import { protect, admin } from '../middlewares/authMiddleware.js'; // Import protect and admin middleware

const router = express.Router();

// Protected route for a user to update their own profile
router.put('/profile', protect, updateUserProfile);

// Admin-only route to get all users (example of using 'admin' middleware)
router.get('/', protect, admin, getAllUsers);

export default router;