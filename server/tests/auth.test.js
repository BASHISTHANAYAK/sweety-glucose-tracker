import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/db.js';
import { initTestDatabase, resetTestDatabase, closeTestDatabase } from './helpers.js';

describe('Authentication API', () => {
  beforeAll(async () => {
    await initTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('registers a new patient and sets an HTTP-only auth cookie', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Patient',
      email: 'patient@example.com',
      password: 'Password123!',
      role: 'doctor', // must be ignored
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Test Patient',
      email: 'patient@example.com',
      role: 'patient',
    });
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.headers['set-cookie']?.some((c) => c.includes('HttpOnly'))).toBe(true);

    const dbUser = await pool.query('SELECT role FROM users WHERE email = $1', [
      'patient@example.com',
    ]);
    expect(dbUser.rows[0].role).toBe('patient');
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUP@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
  });

  it('logs in with valid credentials and returns current user from /me', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@example.com',
      password: 'Password123!',
    });

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('login@example.com');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Login User');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Wrong Pass User',
      email: 'wrong@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'wrong@example.com',
      password: 'Incorrect!',
    });

    expect(res.status).toBe(401);
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const meRes = await request(app).get('/api/auth/me');
    const readingsRes = await request(app).get('/api/readings');
    const reportsRes = await request(app).get('/api/reports/daily');

    expect(meRes.status).toBe(401);
    expect(readingsRes.status).toBe(401);
    expect(reportsRes.status).toBe(401);
  });

  it('allows explicit localhost origins with credentials and rejects unlisted origins', async () => {
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:4173',
      'http://localhost:4174',
    ];

    for (const origin of allowedOrigins) {
      const res = await request(app).get('/api/health').set('Origin', origin);
      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    }

    const blocked = await request(app).get('/api/health').set('Origin', 'http://evil.example');
    expect(blocked.status).toBe(403);
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});
