import request from 'supertest';
import app from '../src/app.js';
import { getTodayDateString } from '../src/utils/dateUtils.js';
import { initTestDatabase, resetTestDatabase, closeTestDatabase } from './helpers.js';

async function registerAgent(name, email) {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return agent;
}

describe('Readings API', () => {
  const today = getTodayDateString();

  beforeAll(async () => {
    await initTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('supports create, read, update, and delete operations', async () => {
    const agent = await registerAgent('CRUD Patient', 'crud@example.com');

    const createRes = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 96,
    });
    expect(createRes.status).toBe(201);
    const id = createRes.body.reading.id;
    expect(createRes.body.reading.readingDate).toBe(today);

    const getRes = await agent.get(`/api/readings/${id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.reading.glucoseValue).toBe(96);

    // Updating the same reading with same date & slot must not conflict with itself
    const updateRes = await agent.put(`/api/readings/${id}`).send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 102,
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.reading.glucoseValue).toBe(102);

    const deleteRes = await agent.delete(`/api/readings/${id}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await agent.get(`/api/readings/${id}`);
    expect(afterDelete.status).toBe(404);
  });

  it('validates glucose value bounds, missing values, decimals, slots, and future dates', async () => {
    const agent = await registerAgent('Val Patient', 'val@example.com');

    const missing = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
    });
    expect(missing.status).toBe(400);

    const belowMin = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 39,
    });
    expect(belowMin.status).toBe(400);

    const aboveMax = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 601,
    });
    expect(aboveMax.status).toBe(400);

    const decimal = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 120.5,
    });
    expect(decimal.status).toBe(400);

    const invalidSlot = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'midnight_snack',
      glucoseValue: 110,
    });
    expect(invalidSlot.status).toBe(400);

    const futureDate = await agent.post('/api/readings').send({
      readingDate: '2099-01-01',
      timeSlot: 'morning_fasting',
      glucoseValue: 110,
    });
    expect(futureDate.status).toBe(400);

    // Valid boundary values 40 and 600 must succeed
    const minOk = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 40,
    });
    expect(minOk.status).toBe(201);

    const maxOk = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'after_breakfast',
      glucoseValue: 600,
    });
    expect(maxOk.status).toBe(201);
  });

  it('prevents duplicate time slots and allows at most 4 readings per day', async () => {
    const agent = await registerAgent('Slot Patient', 'slot@example.com');
    const slots = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

    for (let i = 0; i < slots.length; i += 1) {
      const res = await agent.post('/api/readings').send({
        readingDate: today,
        timeSlot: slots[i],
        glucoseValue: 100 + i * 10,
      });
      expect(res.status).toBe(201);
    }

    const dupRes = await agent.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'after_lunch',
      glucoseValue: 150,
    });
    expect(dupRes.status).toBe(409);

    const listRes = await agent.get(`/api/readings?date=${today}`);
    expect(listRes.body.pagination.totalRecords).toBe(4);
  });

  it('isolates readings between different patients', async () => {
    const alice = await registerAgent('Alice', 'alice@example.com');
    const bob = await registerAgent('Bob', 'bob@example.com');

    const created = await alice.post('/api/readings').send({
      readingDate: today,
      timeSlot: 'morning_fasting',
      glucoseValue: 105,
    });
    const readingId = created.body.reading.id;

    expect((await bob.get('/api/readings')).body.readings).toHaveLength(0);
    expect((await bob.get(`/api/readings/${readingId}`)).status).toBe(404);
    expect(
      (
        await bob.put(`/api/readings/${readingId}`).send({
          readingDate: today,
          timeSlot: 'morning_fasting',
          glucoseValue: 200,
        })
      ).status
    ).toBe(404);
    expect((await bob.delete(`/api/readings/${readingId}`)).status).toBe(404);
  });

  it('paginates readings with LIMIT and OFFSET', async () => {
    const agent = await registerAgent('Page Patient', 'page@example.com');

    const dates = [
      '2025-10-01',
      '2025-10-02',
      '2025-10-03',
      '2025-10-04',
      '2025-10-05',
      '2025-10-06',
    ];
    for (const date of dates) {
      await agent.post('/api/readings').send({
        readingDate: date,
        timeSlot: 'morning_fasting',
        glucoseValue: 110,
      });
    }

    const page1 = await agent.get('/api/readings?page=1&limit=4');
    expect(page1.status).toBe(200);
    expect(page1.body.readings).toHaveLength(4);
    expect(page1.body.pagination).toEqual({
      totalRecords: 6,
      totalPages: 2,
      currentPage: 1,
      limit: 4,
    });

    const page2 = await agent.get('/api/readings?page=2&limit=4');
    expect(page2.status).toBe(200);
    expect(page2.body.readings).toHaveLength(2);
    expect(page2.body.pagination.currentPage).toBe(2);
  });
});
