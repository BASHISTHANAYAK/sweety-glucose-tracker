import { TIME_SLOTS, MIN_GLUCOSE, MAX_GLUCOSE } from './constants.js';
import { isValidDateString, isFutureDate } from './dateUtils.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput({ name, email, password }) {
  const errors = {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters long.';
  } else if (name.trim().length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (typeof password !== 'string' || password.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
  } else if (password.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.';
  }

  return errors;
}

export function validateLoginInput({ email, password }) {
  const errors = {};

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required.';
  }

  return errors;
}

export function validateReadingInput({ readingDate, timeSlot, glucoseValue }) {
  const errors = {};

  if (!readingDate || !isValidDateString(readingDate)) {
    errors.readingDate = 'Please provide a valid date in YYYY-MM-DD format.';
  } else if (isFutureDate(readingDate)) {
    errors.readingDate = 'Future dates are not allowed.';
  }

  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) {
    errors.timeSlot =
      'Invalid time slot. Choose morning fasting, after breakfast, after lunch, or after dinner.';
  }

  if (glucoseValue === undefined || glucoseValue === null || glucoseValue === '') {
    errors.glucoseValue = 'Glucose value is required.';
  } else {
    const raw = String(glucoseValue).trim();
    if (typeof glucoseValue === 'boolean' || raw === '' || !/^-?\d+(\.\d+)?$/.test(raw)) {
      errors.glucoseValue = 'Glucose value must be a valid whole number.';
    } else if (raw.includes('.') || !Number.isInteger(Number(raw))) {
      errors.glucoseValue = 'Glucose value must be a whole number (no decimals).';
    } else {
      const numericValue = Number(raw);
      if (numericValue < MIN_GLUCOSE) {
        errors.glucoseValue = `Glucose value must be at least ${MIN_GLUCOSE} mg/dL.`;
      } else if (numericValue > MAX_GLUCOSE) {
        errors.glucoseValue = `Glucose value cannot exceed ${MAX_GLUCOSE} mg/dL.`;
      }
    }
  }

  return errors;
}

export function parsePositiveInt(value) {
  const str = String(value ?? '').trim();
  if (!/^\d+$/.test(str)) {
    return null;
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    return null;
  }
  return num;
}
