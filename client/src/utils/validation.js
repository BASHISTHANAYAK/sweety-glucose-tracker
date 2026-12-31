import { TIME_SLOTS, MIN_GLUCOSE, MAX_GLUCOSE } from './constants';
import { getTodayDateString } from './dateUtils';

export function validateReadingForm({ readingDate, timeSlot, glucoseValue }) {
  const errors = {};
  const today = getTodayDateString();

  if (!readingDate || !/^\d{4}-\d{2}-\d{2}$/.test(readingDate)) {
    errors.readingDate = 'Please select a valid date.';
  } else if (readingDate > today) {
    errors.readingDate = 'Future dates are not allowed.';
  }

  const validSlots = TIME_SLOTS.map((slot) => slot.value);
  if (!timeSlot || !validSlots.includes(timeSlot)) {
    errors.timeSlot = 'Please select a valid time slot.';
  }

  const raw = glucoseValue === undefined || glucoseValue === null ? '' : String(glucoseValue).trim();
  if (raw === '') {
    errors.glucoseValue = 'Glucose value is required.';
  } else if (!/^-?\d+(\.\d+)?$/.test(raw)) {
    errors.glucoseValue = 'Glucose value must be a whole number.';
  } else if (raw.includes('.') || !Number.isInteger(Number(raw))) {
    errors.glucoseValue = 'Glucose value must be a whole number (no decimals).';
  } else {
    const num = Number(raw);
    if (num < MIN_GLUCOSE) {
      errors.glucoseValue = `Glucose value must be at least ${MIN_GLUCOSE} mg/dL.`;
    } else if (num > MAX_GLUCOSE) {
      errors.glucoseValue = `Glucose value cannot exceed ${MAX_GLUCOSE} mg/dL.`;
    }
  }

  return errors;
}

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) {
    return 'Unable to connect to the server. Please make sure the backend is running.';
  }

  if (err.response.data?.message) {
    return err.response.data.message;
  }

  if (err.response.status >= 500) {
    return 'A server error occurred. Please try again later.';
  }

  return fallback;
}
