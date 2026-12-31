import pool from '../config/db.js';
import {
  TIME_SLOT_LABELS,
  MAX_READINGS_PER_DAY,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
} from '../utils/constants.js';
import { AppError } from '../utils/errors.js';

export const SLOT_ORDER_SQL = `CASE time_slot
  WHEN 'morning_fasting' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
  ELSE 5
END`;

export function formatReading(row) {
  return {
    id: row.id,
    userId: row.user_id,
    readingDate: row.reading_date,
    timeSlot: row.time_slot,
    timeSlotLabel: TIME_SLOT_LABELS[row.time_slot] || row.time_slot,
    glucoseValue: row.glucose_value,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getReadings({
  userId,
  page = 1,
  limit = DEFAULT_PAGE_LIMIT,
  date,
  startDate,
  endDate,
  timeSlot,
}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(MAX_PAGE_LIMIT, Math.max(1, Number(limit) || DEFAULT_PAGE_LIMIT));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['user_id = $1'];
  const params = [userId];

  if (date) {
    params.push(date);
    conditions.push(`reading_date = $${params.length}`);
  } else {
    if (startDate) {
      params.push(startDate);
      conditions.push(`reading_date >= $${params.length}`);
    }
    if (endDate) {
      params.push(endDate);
      conditions.push(`reading_date <= $${params.length}`);
    }
  }

  if (timeSlot) {
    params.push(timeSlot);
    conditions.push(`time_slot = $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  const queryParams = [...params, safeLimit, offset];
  const [countResult, dataResult] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
      params
    ),
    pool.query(
      `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
       FROM readings
       WHERE ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
       LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
      queryParams
    ),
  ]);
  const totalRecords = countResult.rows[0].total;
  const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / safeLimit);

  return {
    readings: dataResult.rows.map(formatReading),
    pagination: {
      totalRecords,
      totalPages,
      currentPage: safePage,
      limit: safeLimit,
    },
  };
}

export async function getReadingById({ readingId, userId }) {
  const result = await pool.query(
    `SELECT id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return formatReading(result.rows[0]);
}

export async function createReading({ userId, readingDate, timeSlot, glucoseValue }) {
  const existingForDate = await pool.query(
    'SELECT id, time_slot FROM readings WHERE user_id = $1 AND reading_date = $2',
    [userId, readingDate]
  );

  const duplicate = existingForDate.rows.find((row) => row.time_slot === timeSlot);
  if (duplicate) {
    throw new AppError(
      `You already have a reading for ${TIME_SLOT_LABELS[timeSlot]} on ${readingDate}.`,
      409
    );
  }

  if (existingForDate.rows.length >= MAX_READINGS_PER_DAY) {
    throw new AppError(
      `Maximum of ${MAX_READINGS_PER_DAY} readings allowed per day.`,
      409
    );
  }

  const result = await pool.query(
    `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at`,
    [userId, readingDate, timeSlot, Number(glucoseValue)]
  );

  return formatReading(result.rows[0]);
}

export async function updateReading({
  readingId,
  userId,
  readingDate,
  timeSlot,
  glucoseValue,
}) {
  const current = await pool.query(
    'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
    [readingId, userId]
  );

  if (current.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  const othersForDate = await pool.query(
    'SELECT id, time_slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
    [userId, readingDate, readingId]
  );

  const duplicate = othersForDate.rows.find((row) => row.time_slot === timeSlot);
  if (duplicate) {
    throw new AppError(
      `You already have a reading for ${TIME_SLOT_LABELS[timeSlot]} on ${readingDate}.`,
      409
    );
  }

  if (othersForDate.rows.length >= MAX_READINGS_PER_DAY) {
    throw new AppError(
      `Maximum of ${MAX_READINGS_PER_DAY} readings allowed per day.`,
      409
    );
  }

  const result = await pool.query(
    `UPDATE readings
     SET reading_date = $1, time_slot = $2, glucose_value = $3
     WHERE id = $4 AND user_id = $5
     RETURNING id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at`,
    [readingDate, timeSlot, Number(glucoseValue), readingId, userId]
  );

  return formatReading(result.rows[0]);
}

export async function deleteReading({ readingId, userId }) {
  const result = await pool.query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
    [readingId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return { id: result.rows[0].id };
}
