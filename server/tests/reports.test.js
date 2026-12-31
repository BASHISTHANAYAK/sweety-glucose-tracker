import request from 'supertest';
import app from '../src/app.js';
import { initTestDatabase, resetTestDatabase, closeTestDatabase } from './helpers.js';

describe('Reports API', () => {
  beforeAll(async () => {
    await initTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('calculates daily, month-to-date, and previous calendar month reports accurately', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Report Patient',
      email: 'report@example.com',
      password: 'Password123!',
    });

    // Previous month (September 2026: 1-30)
    const entries = [
      { readingDate: '2026-09-01', timeSlot: 'morning_fasting', glucoseValue: 90 },
      { readingDate: '2026-09-30', timeSlot: 'after_dinner', glucoseValue: 150 },
      // Month-to-date (October 2026: 1-15)
      { readingDate: '2026-10-05', timeSlot: 'morning_fasting', glucoseValue: 100 },
      { readingDate: '2026-10-15', timeSlot: 'morning_fasting', glucoseValue: 95 },
      { readingDate: '2026-10-15', timeSlot: 'after_lunch', glucoseValue: 160 },
      // Outside MTD window (should not affect Oct 15 MTD)
      { readingDate: '2026-10-20', timeSlot: 'morning_fasting', glucoseValue: 300 },
    ];

    for (const entry of entries) {
      const res = await agent.post('/api/readings').send(entry);
      expect(res.status).toBe(201);
    }

    const dailyRes = await agent.get('/api/reports/daily?date=2026-10-15');
    expect(dailyRes.status).toBe(200);
    expect(dailyRes.body.startDate).toBe('2026-10-15');
    expect(dailyRes.body.endDate).toBe('2026-10-15');
    expect(dailyRes.body.summary).toEqual({
      highest: 160,
      lowest: 95,
      average: 127.5,
      totalReadings: 2,
    });
    expect(dailyRes.body.readings).toHaveLength(2);

    const mtdRes = await agent.get('/api/reports/month-to-date?date=2026-10-15');
    expect(mtdRes.status).toBe(200);
    expect(mtdRes.body.startDate).toBe('2026-10-01');
    expect(mtdRes.body.endDate).toBe('2026-10-15');
    expect(mtdRes.body.summary).toEqual({
      highest: 160,
      lowest: 95,
      average: 118.3,
      totalReadings: 3,
    });

    const monthlyRes = await agent.get('/api/reports/monthly?date=2026-10-15');
    expect(monthlyRes.status).toBe(200);
    expect(monthlyRes.body.startDate).toBe('2026-09-01');
    expect(monthlyRes.body.endDate).toBe('2026-09-30');
    expect(monthlyRes.body.summary).toEqual({
      highest: 150,
      lowest: 90,
      average: 120,
      totalReadings: 2,
    });
  });

  it('handles year transitions, leap years, and empty reports without returning zeros', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Edge Patient',
      email: 'edge@example.com',
      password: 'Password123!',
    });

    const janRes = await agent.get('/api/reports/monthly?date=2026-01-10');
    expect(janRes.status).toBe(200);
    expect(janRes.body.startDate).toBe('2025-12-01');
    expect(janRes.body.endDate).toBe('2025-12-31');
    expect(janRes.body.summary).toEqual({
      highest: null,
      lowest: null,
      average: null,
      totalReadings: 0,
    });

    const leapRes = await agent.get('/api/reports/monthly?date=2024-03-15');
    expect(leapRes.status).toBe(200);
    expect(leapRes.body.startDate).toBe('2024-02-01');
    expect(leapRes.body.endDate).toBe('2024-02-29');
  });
});
