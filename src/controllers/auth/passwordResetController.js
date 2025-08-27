// backend/controllers/auth/passwordResetController.js
import crypto from 'crypto';
import User from '../../models/User.js';
import PasswordResetToken from '../../models/PasswordResetToken.js';
import sendEmail from '../../utils/sendEmail.js';

export const requestPasswordReset = async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: 'User not found' });

  const token = crypto.randomBytes(32).toString('hex');
  const expiry = Date.now() + 1000 * 60 * 15; // 15 min

  await PasswordResetToken.create({ userId: user._id, token, expiresAt: expiry });

  const resetLink = `${process.env.FRONTEND_URL}/reset-password/${token}`;
  await sendEmail(user.email, 'Reset Password', `Click here: ${resetLink}`);

  res.json({ message: 'Password reset email sent' });
};

export const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  const resetEntry = await PasswordResetToken.findOne({ token });
  if (!resetEntry || resetEntry.expiresAt < Date.now())
    return res.status(400).json({ message: 'Invalid or expired token' });

  const user = await User.findById(resetEntry.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });

  user.password = password;
  await user.save();

  await PasswordResetToken.deleteOne({ _id: resetEntry._id });
  res.json({ message: 'Password updated successfully' });
};
