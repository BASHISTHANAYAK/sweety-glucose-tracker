import { env } from '../config/env.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

function pad(value) {
  return String(value).padStart(2, '0');
}

export function getTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: env.appTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidMonthString(monthStr) {
  if (typeof monthStr !== 'string' || !MONTH_REGEX.test(monthStr)) {
    return false;
  }

  const [year, month] = monthStr.split('-').map(Number);
  return year >= 1900 && year <= 2100 && month >= 1 && month <= 12;
}

export function isFutureDate(dateStr) {
  return dateStr > getTodayDateString();
}

export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getDailyRange(dateStr) {
  return { startDate: dateStr, endDate: dateStr };
}

export function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-');
  return {
    startDate: `${year}-${month}-01`,
    endDate: dateStr,
  };
}

export function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  let prevYear = year;
  let prevMonth = month - 1;

  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear -= 1;
  }

  const lastDay = getDaysInMonth(prevYear, prevMonth);
  return {
    startDate: `${prevYear}-${pad(prevMonth)}-01`,
    endDate: `${prevYear}-${pad(prevMonth)}-${pad(lastDay)}`,
  };
}

export function getMonthRange(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const lastDay = getDaysInMonth(year, month);
  return {
    startDate: `${year}-${pad(month)}-01`,
    endDate: `${year}-${pad(month)}-${pad(lastDay)}`,
    daysInMonth: lastDay,
  };
}
