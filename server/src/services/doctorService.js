import pool from '../config/db.js';
import { AppError } from '../utils/errors.js';
import { SLOT_ORDER_SQL } from './readingService.js';

export async function getAssignedPatients(doctorId, search = '') {
  const params = [doctorId];
  let searchCondition = '';

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    params.push(`%${trimmedSearch}%`);
    searchCondition = `AND (u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`;
  }

  const result = await pool.query(
    `SELECT
       u.id,
       u.name,
       u.email,
       dp.created_at AS assigned_at,
       COUNT(r.id)::int AS total_readings,
       MAX(r.reading_date) AS last_reading_date,
       (
         SELECT lr.glucose_value
         FROM readings lr
         WHERE lr.user_id = u.id
         ORDER BY lr.reading_date DESC, ${SLOT_ORDER_SQL} DESC
         LIMIT 1
       ) AS latest_glucose_value
     FROM doctor_patients dp
     INNER JOIN users u ON u.id = dp.patient_id
     LEFT JOIN readings r ON r.user_id = u.id
     WHERE dp.doctor_id = $1
       AND u.role = 'patient'
       ${searchCondition}
     GROUP BY u.id, u.name, u.email, dp.created_at
     ORDER BY u.name ASC`,
    params
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    assignedAt: row.assigned_at,
    totalReadings: row.total_readings,
    lastReadingDate: row.last_reading_date,
    latestGlucoseValue: row.latest_glucose_value,
  }));
}

export async function assertPatientAssigned(doctorId, patientId) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM doctor_patients dp
     INNER JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1
       AND dp.patient_id = $2
       AND u.role = 'patient'`,
    [doctorId, patientId]
  );

  if (result.rows.length === 0) {
    throw new AppError('You do not have access to this patient.', 403);
  }

  return result.rows[0];
}
