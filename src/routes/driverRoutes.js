// backend/src/routes/driverRoutes.js
import express from 'express';
import { registerDriver, getDriverProfile, toggleDriverAvailability } from '../controllers/driverController.js';
import { protect } from '../middlewares/authMiddleware.js'; // Assuming drivers also use JWT for their app

const router = express.Router();

router.post('/register', registerDriver); // Public route for driver sign-up

// Driver-specific protected routes (assuming a driver can also be authenticated)
// You might need a separate 'driverProtect' middleware if driver authentication differs from user
router.get('/profile', protect, getDriverProfile); // Example: Get driver's own profile
router.put('/toggle-availability', protect, toggleDriverAvailability); // Example: Driver toggles their availability

export default router;