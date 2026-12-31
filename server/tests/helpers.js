import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../src/config/db.js';
import { env } from '../src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function assertTestDatabase() {
  const url = env.databaseUrl || '';
  if (!url || !url.toLowerCase().includes('test')) {
    throw new Error(
      'Refusing to run destructive backend tests without a dedicated TEST_DATABASE_URL containing "test".'
    );
  }
}

export async function initTestDatabase() {
  assertTestDatabase();
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
}

export async function resetTestDatabase() {
  assertTestDatabase();
  await pool.query('TRUNCATE TABLE doctor_patients, readings, users RESTART IDENTITY CASCADE');
}

export async function closeTestDatabase() {
  await pool.end();
}
