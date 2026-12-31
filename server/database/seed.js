import bcrypt from 'bcrypt';
import pool from '../src/config/db.js';
import { getTodayDateString, getDaysInMonth } from '../src/utils/dateUtils.js';
import { TIME_SLOTS } from '../src/utils/constants.js';

const SALT_ROUNDS = 10;

const DEMO_USERS = [
  {
    name: 'Dr. Kavita Rao',
    email: 'doctor@sweety.test',
    password: process.env.SEED_DOCTOR_PASSWORD || 'Doctor123!',
    role: 'doctor',
    assigned: false,
  },
  {
    name: 'Arjun Patel',
    email: 'arjun@sweety.test',
    password: process.env.SEED_PATIENT_PASSWORD || 'Patient123!',
    role: 'patient',
    assigned: true,
  },
  {
    name: 'Priya Sharma',
    email: 'priya@sweety.test',
    password: process.env.SEED_PATIENT_PASSWORD || 'Patient123!',
    role: 'patient',
    assigned: true,
  },
  {
    name: 'Rohan Verma',
    email: 'rohan@sweety.test',
    password: process.env.SEED_PATIENT_PASSWORD || 'Patient123!',
    role: 'patient',
    assigned: true,
  },
  {
    name: 'Meera Nair',
    email: 'meera@sweety.test',
    password: process.env.SEED_PATIENT_PASSWORD || 'Patient123!',
    role: 'patient',
    assigned: false,
  },
];

function pad(value) {
  return String(value).padStart(2, '0');
}

function getPreviousMonth(year, month) {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

// Deterministic synthetic glucose value so repeated seed runs stay consistent.
function buildGlucoseValue(patientIndex, day, slotIndex) {
  const baseBySlot = [98, 138, 146, 132];
  const patientOffset = [0, 14, -8, 22][patientIndex % 4];
  const variation = ((day * 17 + slotIndex * 11 + patientIndex * 7) % 35) - 15;
  const raw = baseBySlot[slotIndex] + patientOffset + variation;
  return Math.max(62, Math.min(260, raw));
}

function buildReadingsForMonth(year, month, maxDay, patientIndex) {
  const rows = [];
  for (let day = 1; day <= maxDay; day += 1) {
    // Skip a few days so charts and reports naturally include gaps.
    if ((day + patientIndex * 3) % 7 === 0) {
      continue;
    }

    const dateStr = `${year}-${pad(month)}-${pad(day)}`;
    TIME_SLOTS.forEach((slot, slotIndex) => {
      // Leave some slots unlogged for variety.
      if ((day + slotIndex + patientIndex) % 5 === 0) {
        return;
      }

      rows.push({
        readingDate: dateStr,
        timeSlot: slot,
        glucoseValue: buildGlucoseValue(patientIndex, day, slotIndex),
      });
    });
  }
  return rows;
}

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userIdsByEmail = {};
    for (const demoUser of DEMO_USERS) {
      const existing = await client.query(
        'SELECT id FROM users WHERE LOWER(email) = $1',
        [demoUser.email.toLowerCase()]
      );

      if (existing.rows.length > 0) {
        userIdsByEmail[demoUser.email] = existing.rows[0].id;
      } else {
        const hash = await bcrypt.hash(demoUser.password, SALT_ROUNDS);
        const inserted = await client.query(
          `INSERT INTO users (name, email, password_hash, role)
           VALUES ($1, $2, $3, $4)
           RETURNING id`,
          [demoUser.name, demoUser.email.toLowerCase(), hash, demoUser.role]
        );
        userIdsByEmail[demoUser.email] = inserted.rows[0].id;
      }
    }

    const doctorId = userIdsByEmail['doctor@sweety.test'];
    const patients = DEMO_USERS.filter((user) => user.role === 'patient');

    for (const patient of patients) {
      if (patient.assigned) {
        await client.query(
          `INSERT INTO doctor_patients (doctor_id, patient_id)
           VALUES ($1, $2)
           ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
          [doctorId, userIdsByEmail[patient.email]]
        );
      }
    }

    const today = getTodayDateString();
    const [curYear, curMonth, curDay] = today.split('-').map(Number);
    const prev = getPreviousMonth(curYear, curMonth);
    const prevMonthDays = getDaysInMonth(prev.year, prev.month);

    let insertedCount = 0;

    for (let i = 0; i < patients.length; i += 1) {
      const patientId = userIdsByEmail[patients[i].email];
      const readings = [
        ...buildReadingsForMonth(prev.year, prev.month, prevMonthDays, i),
        ...buildReadingsForMonth(curYear, curMonth, curDay, i),
      ];

      for (const reading of readings) {
        const result = await client.query(
          `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
          [patientId, reading.readingDate, reading.timeSlot, reading.glucoseValue]
        );
        insertedCount += result.rowCount;
      }
    }

    await client.query('COMMIT');
    console.log(`Seed complete. Users ensured: ${DEMO_USERS.length}. New readings added: ${insertedCount}.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
