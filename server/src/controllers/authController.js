import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME } from '../utils/constants.js';
import { AppError } from '../utils/errors.js';
import { validateRegisterInput, validateLoginInput } from '../utils/validators.js';
import { registerUser, loginUser, signAuthToken, formatUser } from '../services/authService.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function register(req, res, next) {
  try {
    const errors = validateRegisterInput(req.body || {});
    if (Object.keys(errors).length > 0) {
      throw new AppError('Please fix the validation errors.', 400, errors);
    }

    const user = await registerUser(req.body);
    const token = signAuthToken(user);

    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const errors = validateLoginInput(req.body || {});
    if (Object.keys(errors).length > 0) {
      throw new AppError('Please provide a valid email and password.', 400, errors);
    }

    const user = await loginUser(req.body);
    const token = signAuthToken(user);

    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  });
  res.status(200).json({ message: 'Logged out successfully.' });
}

export function me(req, res) {
  res.status(200).json({ user: formatUser(req.user) });
}
