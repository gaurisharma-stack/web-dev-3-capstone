import { ZodError } from 'zod';

export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Central error handler: every thrown error ends up here with a consistent JSON shape.
export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let errors;

  if (err instanceof ZodError) {
    status = 400;
    errors = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    message = errors[0]?.message || 'Invalid input';
  } else if (err.name === 'ValidationError') {
    status = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0]?.message || 'Invalid input';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = `A record with this ${field} already exists`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session has expired. Please log in again';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message, ...(errors && { errors }), ...(err.details && { details: err.details }) });
};
