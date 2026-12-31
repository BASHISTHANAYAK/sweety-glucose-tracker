import {
  getTodayDateString,
  isValidDateString,
  isValidMonthString,
} from '../utils/dateUtils.js';
import { AppError } from '../utils/errors.js';
import {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  getMonthlyTrends,
} from '../services/reportService.js';

function resolveReportDate(rawDate) {
  if (!rawDate) {
    return getTodayDateString();
  }
  if (!isValidDateString(rawDate)) {
    throw new AppError('Invalid date parameter. Use YYYY-MM-DD format.', 400);
  }
  return rawDate;
}

function resolveMonth(rawMonth) {
  if (!rawMonth) {
    return getTodayDateString().slice(0, 7);
  }
  if (!isValidMonthString(rawMonth)) {
    throw new AppError('Invalid month parameter. Use YYYY-MM format.', 400);
  }
  return rawMonth;
}

export async function daily(req, res, next) {
  try {
    const dateStr = resolveReportDate(req.query.date);
    const report = await getDailyReport(req.user.id, dateStr);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function monthToDate(req, res, next) {
  try {
    const dateStr = resolveReportDate(req.query.date);
    const report = await getMonthToDateReport(req.user.id, dateStr);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function monthly(req, res, next) {
  try {
    const dateStr = resolveReportDate(req.query.date);
    const report = await getMonthlyReport(req.user.id, dateStr);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function trends(req, res, next) {
  try {
    const monthStr = resolveMonth(req.query.month);
    const data = await getMonthlyTrends(req.user.id, monthStr);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}
