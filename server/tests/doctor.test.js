import bcrypt from 'bcrypt';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/db.js';
import { initTestDatabase, resetTestDatabase, closeTestDatabase } from './helpers.js';

describe('Doctor Authorization API', () => {
  beforeAll(async () => {
    await initTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('allows doctor access to assigned patients and blocks unassigned patients', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const docRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Dr. Test', 'doc@example.com', $1, 'doctor')
       RETURNING id`,
      [passwordHash]
    );
    const doctorId = docRes.rows[0].id;

    const assignedRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Assigned Patient', 'assigned@example.com', $1, 'patient')
       RETURNING id`,
      [passwordHash]
    );
    const assignedId = assignedRes.rows[0].id;

    const unassignedRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Unassigned Patient', 'unassigned@example.com', $1, 'patient')
       RETURNING id`,
      [passwordHash]
    );
    const unassignedId = unassignedRes.rows[0].id;

    await pool.query(
      'INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)',
      [doctorId, assignedId]
    );

    await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, '2026-10-10', 'morning_fasting', 110)`,
      [assignedId]
    );

    const docAgent = request.agent(app);
    await docAgent.post('/api/auth/login').send({
      email: 'doc@example.com',
      password: 'Password123!',
    });

    const listRes = await docAgent.get('/api/doctor/patients');
    expect(listRes.status).toBe(200);
    expect(listRes.body.patients).toHaveLength(1);
    expect(listRes.body.patients[0].id).toBe(assignedId);

    const assignedReadings = await docAgent.get(`/api/doctor/patients/${assignedId}/readings`);
    expect(assignedReadings.status).toBe(200);
    expect(assignedReadings.body.readings).toHaveLength(1);

    const assignedReports = await docAgent.get(
      `/api/doctor/patients/${assignedId}/reports?type=daily&date=2026-10-10`
    );
    expect(assignedReports.status).toBe(200);
    expect(assignedReports.body.summary.average).toBe(110);

    const deniedReadings = await docAgent.get(`/api/doctor/patients/${unassignedId}/readings`);
    expect(deniedReadings.status).toBe(403);

    const deniedReports = await docAgent.get(`/api/doctor/patients/${unassignedId}/reports`);
    expect(deniedReports.status).toBe(403);

    // Doctor must not mutate readings via patient endpoints
    const cannotCreate = await docAgent.post('/api/readings').send({
      readingDate: '2026-10-10',
      timeSlot: 'after_lunch',
      glucoseValue: 130,
    });
    expect(cannotCreate.status).toBe(403);
  });

  it('prevents patients from accessing doctor endpoints', async () => {
    const patientAgent = request.agent(app);
    await patientAgent.post('/api/auth/register').send({
      name: 'Regular Patient',
      email: 'regular@example.com',
      password: 'Password123!',
    });

    const res = await patientAgent.get('/api/doctor/patients');
    expect(res.status).toBe(403);
  });

  it('orders latest glucose value by time slot rather than insertion order', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const docRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Dr. Order', 'doc-order@example.com', $1, 'doctor')
       RETURNING id`,
      [passwordHash]
    );
    const patientRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Backfill Patient', 'backfill@example.com', $1, 'patient')
       RETURNING id`,
      [passwordHash]
    );

    await pool.query(
      'INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)',
      [docRes.rows[0].id, patientRes.rows[0].id]
    );

    // Log after_dinner first, then backfill morning_fasting later on the same date.
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, '2026-10-10', 'after_dinner', 148)`,
      [patientRes.rows[0].id]
    );
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, '2026-10-10', 'morning_fasting', 92)`,
      [patientRes.rows[0].id]
    );

    const docAgent = request.agent(app);
    await docAgent.post('/api/auth/login').send({
      email: 'doc-order@example.com',
      password: 'Password123!',
    });

    const res = await docAgent.get('/api/doctor/patients');
    expect(res.status).toBe(200);
    expect(res.body.patients[0].latestGlucoseValue).toBe(148);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
