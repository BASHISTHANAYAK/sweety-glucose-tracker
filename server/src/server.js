import app from './app.js';
import pool from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to PostgreSQL.');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`Sweety API listening on http://localhost:${env.port}`);
  });
}

start();
