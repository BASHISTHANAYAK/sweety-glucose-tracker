import { TIME_SLOTS, DEFAULT_PAGE_LIMIT } from '../utils/constants.js';
import {
  getTodayDateString,
  isValidDateString,
  isValidMonthString,
} from '../utils/dateUtils.js';
import { AppError } from '../utils/errors.js';
import { parsePositiveInt } from '../utils/validators.js';
import { getAssignedPatients, assertPatientAssigned } from '../services/doctorService.js';
import { getReadings } from '../services/readingService.js';
import {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  getMonthlyTrends,
} from '../services/reportService.js';

export async function listPatients(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const patients = await getAssignedPatients(req.user.id, search);
    res.status(200).json({ patients });
  } catch (err) {
    next(err);
  }
}

export async function getPatientReadings(req, res, next) {
  try {
    const patientId = parsePositiveInt(req.params.id);
    if (!patientId) {
      throw new AppError('Invalid patient ID.', 400);
    }

    const patient = await assertPatientAssigned(req.user.id, patientId);

    const { page, limit, date, timeSlot } = req.query;
    const parsedPage = page !== undefined ? parsePositiveInt(page) : 1;
    if (!parsedPage) {
      throw new AppError('Page must be a positive integer.', 400);
    }

    const parsedLimit = limit !== undefined ? parsePositiveInt(limit) : DEFAULT_PAGE_LIMIT;
    if (!parsedLimit) {
      throw new AppError('Limit must be a positive integer.', 400);
    }

    if (date && !isValidDateString(date)) {
      throw new AppError('Invalid date filter. Use YYYY-MM-DD format.', 400);
    }
    if (timeSlot && !TIME_SLOTS.includes(timeSlot)) {
      throw new AppError('Invalid time slot filter.', 400);
    }

    const result = await getReadings({
      userId: patientId,
      page: parsedPage,
      limit: parsedLimit,
      date,
      timeSlot,
    });

    res.status(200).json({ patient, ...result });
  } catch (err) {
    next(err);
  }
}

export async function getPatientReports(req, res, next) {
  try {
    const patientId = parsePositiveInt(req.params.id);
    if (!patientId) {
      throw new AppError('Invalid patient ID.', 400);
    }

    const patient = await assertPatientAssigned(req.user.id, patientId);
    const reportType = req.query.type || 'daily';

    if (reportType === 'trends') {
      const monthStr = req.query.month || getTodayDateString().slice(0, 7);
      if (!isValidMonthString(monthStr)) {
        throw new AppError('Invalid month parameter. Use YYYY-MM format.', 400);
      }
      const report = await getMonthlyTrends(patientId, monthStr);
      return res.status(200).json({ patient, ...report });
    }

    const dateStr = req.query.date || getTodayDateString();
    if (!isValidDateString(dateStr)) {
      throw new AppError('Invalid date parameter. Use YYYY-MM-DD format.', 400);
    }

    let report;
    if (reportType === 'daily') {
      report = await getDailyReport(patientId, dateStr);
    } else if (reportType === 'month-to-date') {
      report = await getMonthToDateReport(patientId, dateStr);
    } else if (reportType === 'monthly') {
      report = await getMonthlyReport(patientId, dateStr);
    } else {
      throw new AppError('Invalid report type.', 400);
    }

    res.status(200).json({ patient, ...report });
  } catch (err) {
    next(err);
  }
}
