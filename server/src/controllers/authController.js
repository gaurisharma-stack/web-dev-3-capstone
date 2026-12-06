import crypto from 'crypto';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';

const sendAuth = (res, user, status = 200) => res.status(status).json({ token: signToken(user._id), user });

// POST /api/auth/register  (public) - always creates a "customer"; admins come from the seed script
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists');
  const user = new User({ name, email });
  await user.setPassword(password);
  await user.save();
  sendAuth(res, user, 201);
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password so attackers cannot probe which emails exist.
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  sendAuth(res, user);
});

// POST /api/auth/logout - JWTs are stateless, so the client simply discards the token.
export const logout = (_req, res) => res.json({ message: 'Logged out' });

// GET /api/auth/me
export const me = (req, res) => res.json({ user: req.user });

// PUT /api/auth/me
export const updateMe = asyncHandler(async (req, res) => {
  req.user.name = req.body.name;
  if (req.body.phone !== undefined) req.user.phone = req.body.phone;
  await req.user.save();
  res.json({ user: req.user });
});

// PUT /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.matchPassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  await user.setPassword(req.body.newPassword);
  await user.save();
  res.json({ message: 'Password updated' });
});

// POST /api/auth/forgot-password
// No email service in this demo: outside production the reset link is returned in the response
// (and logged) so the flow can be demonstrated. Response is identical whether or not the email exists.
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const payload = { message: 'If that email is registered, a reset link has been generated.' };
  if (user) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(raw).digest('hex');
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    const url = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${raw}`;
    console.log(`[demo] password reset link for ${user.email}: ${url}`);
    if (process.env.NODE_ENV !== 'production') payload.resetUrl = url;
  }
  res.json(payload);
});

// POST /api/auth/reset-password/:token
export const resetPassword = asyncHandler(async (req, res) => {
  const hash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select(
    '+resetTokenHash +resetTokenExpires'
  );
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');
  await user.setPassword(req.body.password);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Password reset. You can now log in.' });
});
