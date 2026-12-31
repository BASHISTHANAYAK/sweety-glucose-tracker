import pool from '../config/db.js';
import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getMonthRange,
} from '../utils/dateUtils.js';
import { formatReading, SLOT_ORDER_SQL } from './readingService.js';

function formatSummary(row) {
  const totalReadings = row.total_readings || 0;
  if (totalReadings === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      totalReadings: 0,
    };
  }

  return {
    highest: row.highest,
    lowest: row.lowest,
    average: Number(row.average),
    totalReadings,
  };
}

export async function getSummaryForRange(userId, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS total_readings,
       MAX(glucose_value)::int AS highest,
       MIN(glucose_value)::int AS lowest,
       ROUND(AVG(glucose_value)::numeric, 1) AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  return formatSummary(result.rows[0]);
}

export async function getDailyReport(userId, dateStr) {
  const { startDate, endDate } = getDailyRange(dateStr);

  const [summary, readingsResult] = await Promise.all([
    getSummaryForRange(userId, startDate, endDate),
    pool.query(
      `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
       FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY ${SLOT_ORDER_SQL} ASC`,
      [userId, dateStr]
    ),
  ]);

  return {
    type: 'daily',
    date: dateStr,
    startDate,
    endDate,
    summary,
    readings: readingsResult.rows.map(formatReading),
  };
}

export async function getMonthToDateReport(userId, dateStr) {
  const { startDate, endDate } = getMonthToDateRange(dateStr);
  const summary = await getSummaryForRange(userId, startDate, endDate);

  return {
    type: 'month-to-date',
    date: dateStr,
    startDate,
    endDate,
    summary,
  };
}

export async function getMonthlyReport(userId, dateStr) {
  const { startDate, endDate } = getPreviousMonthRange(dateStr);
  const summary = await getSummaryForRange(userId, startDate, endDate);

  return {
    type: 'monthly',
    date: dateStr,
    startDate,
    endDate,
    summary,
  };
}

export async function getMonthlyTrends(userId, monthStr) {
  const { startDate, endDate, daysInMonth } = getMonthRange(monthStr);

  const [summary, dailyResult] = await Promise.all([
    getSummaryForRange(userId, startDate, endDate),
    pool.query(
      `SELECT
         reading_date,
         ROUND(AVG(glucose_value)::numeric, 1) AS average,
         MAX(glucose_value)::int AS highest,
         MIN(glucose_value)::int AS lowest,
         COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3
       GROUP BY reading_date
       ORDER BY reading_date ASC`,
      [userId, startDate, endDate]
    ),
  ]);

  const points = dailyResult.rows.map((row) => ({
    date: row.reading_date,
    average: Number(row.average),
    highest: row.highest,
    lowest: row.lowest,
    count: row.count,
  }));

  return {
    month: monthStr,
    startDate,
    endDate,
    daysInMonth,
    summary,
    points,
  };
}
