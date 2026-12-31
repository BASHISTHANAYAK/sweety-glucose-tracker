import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function notFoundHandler(_req, _res, next) {
  next(new AppError('Route not found.', 404));
}

export function errorHandler(err, _req, res, _next) {
  if (err.code === '23505') {
    if (err.constraint === 'unique_user_date_slot') {
      return res.status(409).json({
        message: 'A reading for this date and time slot already exists.',
      });
    }
    return res.status(409).json({
      message: 'A record with this value already exists.',
    });
  }

  if (err.code === '23514' || err.code === '22P02') {
    return res.status(400).json({
      message: 'Invalid input data.',
    });
  }

  if (err instanceof AppError || err.isOperational) {
    const body = { message: err.message };
    if (err.details) {
      body.errors = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  if (!env.isTest) {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    message: 'An unexpected server error occurred.',
  });
}
