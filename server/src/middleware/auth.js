import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// protect: requires a valid "Authorization: Bearer <jwt>" header and an active account.
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please log in to continue');

  const payload = jwt.verify(token, process.env.JWT_SECRET); // throws on invalid/expired -> handled centrally
  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, 'This account no longer exists');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  req.user = user;
  next();
});

// authorize: role check enforced on the SERVER, independent of what the UI hides.
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to do this'));
    }
    next();
  };
