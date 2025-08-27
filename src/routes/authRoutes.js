// backend/src/routes/authRoutes.js
import express from 'express';
import {
  registerUser,
  loginUser,
  googleLogin,
  facebookLogin,
  getUserProfile,
  requestPasswordReset,
  resetPassword,
} from '../controllers/authController.js';

import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// 🔓 Public Routes
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/google-login', googleLogin);
router.post('/facebook-login', facebookLogin);
router.post('/request-reset', requestPasswordReset); // Send email with reset link
router.post('/reset-password/:token', resetPassword); // Accept new password

// 🔒 Private Routes
router.get('/profile', protect, getUserProfile);

export default router;
